"""Mail diagnostics, safe Resend error logging, anonymous mail telemetry, and reset-password hardening."""

from __future__ import annotations

import logging
import sys
import uuid
from pathlib import Path
from unittest.mock import MagicMock, patch

import httpx
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.auth import hash_password
from app.config import get_settings
from app.database import SessionLocal, init_db
from app.mail import mail_config_status, send_password_reset_email
from app.main import app
from app.models import UsageEvent, User
from app.session_auth import create_password_reset_token, create_session


def _clear_mail_events() -> None:
    db = SessionLocal()
    try:
        db.query(UsageEvent).filter(
            UsageEvent.event_type.in_(("password_reset_sent", "password_reset_failed"))
        ).delete(synchronize_session=False)
        db.commit()
    finally:
        db.close()


def _set_mail_env(monkeypatch, *, key: str, from_email: str, base_url: str) -> None:
    monkeypatch.setenv("RESEND_API_KEY", key)
    monkeypatch.setenv("RESEND_FROM_EMAIL", from_email)
    monkeypatch.setenv("FRONTEND_BASE_URL", base_url)
    get_settings.cache_clear()


def test_mail_config_status_variants(monkeypatch):
    try:
        _set_mail_env(
            monkeypatch,
            key="",
            from_email="Baseline <onboarding@resend.dev>",
            base_url="http://localhost:3000",
        )
        unconf = mail_config_status()
        assert unconf["status"] == "unconfigured"
        assert unconf["configured"] is False
        assert unconf["from_domain"] == "resend.dev"
        assert any("RESEND_API_KEY" in w for w in unconf["warnings"])
        assert any("sandbox" in w for w in unconf["warnings"])
        assert any("localhost" in w for w in unconf["warnings"])

        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@baseline.app>",
            base_url="https://hdbaseline.com/",
        )
        bad_domain = mail_config_status()
        assert bad_domain["status"] == "warning"
        assert bad_domain["configured"] is True
        assert bad_domain["from_domain"] == "baseline.app"
        assert bad_domain["frontend_base_url"] == "https://hdbaseline.com"
        assert any("baseline.app" in w for w in bad_domain["warnings"])

        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="http://127.0.0.1:3000",
        )
        local_url = mail_config_status()
        assert local_url["status"] == "warning"
        assert any("localhost" in w for w in local_url["warnings"])

        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="https://hdbaseline.com",
        )
        ready = mail_config_status()
        assert ready["status"] == "ready"
        assert ready["configured"] is True
        assert ready["from_domain"] == "hdbaseline.com"
        assert ready["frontend_base_url"] == "https://hdbaseline.com"
        assert ready["warnings"] == []
    finally:
        get_settings.cache_clear()


def test_send_password_reset_email_missing_key(monkeypatch, caplog):
    init_db()
    _clear_mail_events()
    try:
        _set_mail_env(
            monkeypatch,
            key="",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="https://hdbaseline.com",
        )
        secret_tok = "tok-should-never-log-123"
        recipient = "hidden.user@domain.com"
        with caplog.at_level(logging.WARNING, logger="hd_biohack.mail"):
            with patch("app.mail.httpx.post") as mock_post:
                ok = send_password_reset_email(
                    to_email=recipient,
                    reset_url=f"https://hdbaseline.com/reset-password?token={secret_tok}",
                    locale="en",
                )
        assert ok is False
        assert mock_post.call_count == 0
        assert "missing_resend_api_key" in caplog.text
        assert recipient not in caplog.text
        assert secret_tok not in caplog.text

        db = SessionLocal()
        try:
            row = (
                db.query(UsageEvent)
                .filter(UsageEvent.event_type == "password_reset_failed")
                .order_by(UsageEvent.id.desc())
                .first()
            )
            assert row is not None
            assert row.user_id is None
            assert row.email == ""
            meta = row.metadata_json or {}
            assert meta.get("status") == 0
            assert meta.get("error_name") == "missing_resend_api_key"
            assert recipient not in str(meta)
            assert secret_tok not in str(meta)
        finally:
            db.close()
    finally:
        _clear_mail_events()
        get_settings.cache_clear()


def test_send_password_reset_email_success_en_and_nl(monkeypatch):
    init_db()
    _clear_mail_events()
    try:
        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="https://hdbaseline.com",
        )
        fake_res = MagicMock()
        fake_res.status_code = 200
        with patch("app.mail.httpx.post", return_value=fake_res) as mock_post:
            ok_en = send_password_reset_email(
                to_email="alex@hdbaseline.com",
                reset_url="https://hdbaseline.com/reset-password?token=abc",
                locale="en",
            )
            ok_nl = send_password_reset_email(
                to_email="maya@hdbaseline.com",
                reset_url="https://hdbaseline.com/reset-password?token=def",
                locale="nl-NL",
            )
        assert ok_en is True
        assert ok_nl is True
        assert mock_post.call_count == 2

        en_payload = mock_post.call_args_list[0].kwargs["json"]
        assert en_payload["from"] == "Baseline <noreply@hdbaseline.com>"
        assert en_payload["to"] == ["alex@hdbaseline.com"]
        assert en_payload["subject"] == "Reset your Baseline password"
        assert "https://hdbaseline.com/reset-password?token=abc" in en_payload["text"]
        assert "html" in en_payload
        assert 'lang="en"' in en_payload["html"]
        assert "Reset your password" in en_payload["html"]
        assert "Choose a new password for your Baseline account." in en_payload["html"]
        assert 'href="https://hdbaseline.com/reset-password?token=abc"' in en_payload["html"]
        assert 'href="https://hdbaseline.com/reset-password"' not in en_payload["html"]
        assert "Design preview" not in en_payload["html"]
        assert "Design preview" not in en_payload["text"]
        assert "—" not in en_payload["html"]
        assert "–" not in en_payload["html"]

        nl_payload = mock_post.call_args_list[1].kwargs["json"]
        assert nl_payload["to"] == ["maya@hdbaseline.com"]
        assert nl_payload["subject"] == "Stel een nieuw wachtwoord in voor Baseline"
        assert "https://hdbaseline.com/reset-password?token=def" in nl_payload["text"]
        assert "html" in nl_payload
        assert 'lang="nl"' in nl_payload["html"]
        assert "Stel een nieuw wachtwoord in" in nl_payload["html"]
        assert "Kies een nieuw wachtwoord voor je Baseline-account." in nl_payload["html"]
        assert 'href="https://hdbaseline.com/reset-password?token=def"' in nl_payload["html"]
        assert 'href="https://hdbaseline.com/reset-password"' not in nl_payload["html"]
        assert "Design preview" not in nl_payload["html"]
        assert "Design preview" not in nl_payload["text"]
        assert "je Baseline-account" in nl_payload["html"]
        assert "—" not in nl_payload["html"]
        assert "–" not in nl_payload["html"]

        db = SessionLocal()
        try:
            rows = (
                db.query(UsageEvent)
                .filter(UsageEvent.event_type == "password_reset_sent")
                .all()
            )
            assert len(rows) == 2
            assert all(r.user_id is None and r.email == "" for r in rows)
        finally:
            db.close()
    finally:
        _clear_mail_events()
        get_settings.cache_clear()


def test_send_password_reset_email_es(monkeypatch):
    init_db()
    _clear_mail_events()
    try:
        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="https://hdbaseline.com",
        )
        fake_res = MagicMock()
        fake_res.status_code = 200
        with patch("app.mail.httpx.post", return_value=fake_res) as mock_post:
            ok_es = send_password_reset_email(
                to_email="sofia@hdbaseline.com",
                reset_url="https://hdbaseline.com/reset-password?token=ghi",
                locale="es-MX",
            )
        assert ok_es is True
        assert mock_post.call_count == 1
        es_payload = mock_post.call_args_list[0].kwargs["json"]
        assert es_payload["subject"] == "Restablece tu contraseña de Baseline"
        assert "https://hdbaseline.com/reset-password?token=ghi" in es_payload["text"]
        assert 'lang="es"' in es_payload["html"]
        assert "Restablece tu contraseña" in es_payload["html"]
        assert "Elige una nueva contraseña para tu cuenta de Baseline." in es_payload["html"]
        assert "Elegir nueva contraseña" in es_payload["html"]
        assert "—" not in es_payload["html"]
        assert "–" not in es_payload["html"]
        assert "usted" not in es_payload["html"].lower()
    finally:
        _clear_mail_events()
        get_settings.cache_clear()


def test_send_password_reset_email_html_design_and_plaintext_fallback(monkeypatch):
    init_db()
    _clear_mail_events()
    try:
        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="https://hdbaseline.com",
        )
        fake_res = MagicMock()
        fake_res.status_code = 200
        en_url = "https://hdbaseline.com/reset-password?token=real-en-token"
        nl_url = "https://hdbaseline.com/reset-password?token=real-nl-token"
        with patch("app.mail.httpx.post", return_value=fake_res) as mock_post:
            send_password_reset_email(
                to_email="alex@hdbaseline.com",
                reset_url=en_url,
                locale="en",
            )
            send_password_reset_email(
                to_email="maya@hdbaseline.com",
                reset_url=nl_url,
                locale="nl",
            )

        en_payload = mock_post.call_args_list[0].kwargs["json"]
        nl_payload = mock_post.call_args_list[1].kwargs["json"]

        assert en_payload["subject"] == "Reset your Baseline password"
        assert nl_payload["subject"] == "Stel een nieuw wachtwoord in voor Baseline"

        assert en_payload["text"]
        assert nl_payload["text"]
        assert en_url in en_payload["text"]
        assert nl_url in nl_payload["text"]
        assert "Choose a new password for Baseline:" in en_payload["text"]
        assert "Kies een nieuw wachtwoord voor je Baseline-account:" in nl_payload["text"]

        for payload, url, heading, expiry, ignore in (
            (
                en_payload,
                en_url,
                "Reset your password",
                "This link expires in 60 minutes and can only be used once.",
                "If you did not ask for a reset, you can ignore this email.",
            ),
            (
                nl_payload,
                nl_url,
                "Stel een nieuw wachtwoord in",
                "Deze link verloopt over 60 minuten en kan maar één keer worden gebruikt.",
                "Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren.",
            ),
        ):
            html_body = payload["html"]
            assert html_body
            assert "background:#f7f6f2" in html_body
            assert 'src="https://hdbaseline.com/apple-icon.png"' in html_body
            assert 'width="64"' in html_body
            assert 'height="64"' in html_body
            assert heading in html_body
            assert "background:#3a5642" in html_body
            assert f'href="{url}"' in html_body
            assert 'href="https://hdbaseline.com/reset-password"' not in html_body
            assert expiry in html_body
            assert ignore in html_body
            assert "Design preview" not in html_body
            assert "Design preview" not in payload["text"]
            assert "—" not in html_body
            assert "–" not in html_body
    finally:
        _clear_mail_events()
        get_settings.cache_clear()


def test_send_password_reset_email_403_logs_safe_error_and_records_failure(monkeypatch, caplog):
    init_db()
    _clear_mail_events()
    try:
        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@baseline.app>",
            base_url="https://hdbaseline.com",
        )
        recipient = "victim.person@private.org"
        secret_tok = "reset-secret-xyz-999"
        fake_res = MagicMock()
        fake_res.status_code = 403
        fake_res.json.return_value = {
            "statusCode": 403,
            "name": "validation_error",
            "message": f"The baseline.app domain is not verified for {recipient}.",
        }
        with caplog.at_level(logging.WARNING, logger="hd_biohack.mail"):
            with patch("app.mail.httpx.post", return_value=fake_res):
                ok = send_password_reset_email(
                    to_email=recipient,
                    reset_url=f"https://hdbaseline.com/reset-password?token={secret_tok}",
                    locale="en",
                )
        assert ok is False
        assert "status=403" in caplog.text
        assert "from_domain=baseline.app" in caplog.text
        assert "validation_error" in caplog.text
        assert "[redacted-email]" in caplog.text
        assert recipient not in caplog.text
        assert secret_tok not in caplog.text

        db = SessionLocal()
        try:
            row = (
                db.query(UsageEvent)
                .filter(UsageEvent.event_type == "password_reset_failed")
                .order_by(UsageEvent.id.desc())
                .first()
            )
            assert row is not None
            assert row.user_id is None
            meta = row.metadata_json or {}
            assert meta.get("status") == 403
            assert meta.get("error_name") == "validation_error"
            assert recipient not in str(meta)
            assert secret_tok not in str(meta)
        finally:
            db.close()
    finally:
        _clear_mail_events()
        get_settings.cache_clear()


def test_send_password_reset_email_transport_error(monkeypatch):
    init_db()
    _clear_mail_events()
    try:
        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@hdbaseline.com>",
            base_url="https://hdbaseline.com",
        )
        with patch("app.mail.httpx.post", side_effect=httpx.ConnectError("boom")):
            ok = send_password_reset_email(
                to_email="alex@hdbaseline.com",
                reset_url="https://hdbaseline.com/reset-password?token=zzz",
                locale="en",
            )
        assert ok is False
        db = SessionLocal()
        try:
            row = (
                db.query(UsageEvent)
                .filter(UsageEvent.event_type == "password_reset_failed")
                .order_by(UsageEvent.id.desc())
                .first()
            )
            assert row is not None
            meta = row.metadata_json or {}
            assert meta.get("status") == 0
            assert meta.get("error_name") == "ConnectError"
        finally:
            db.close()
    finally:
        _clear_mail_events()
        get_settings.cache_clear()


def test_admin_overview_pulse_includes_mail_health_without_polluting_dau(monkeypatch):
    init_db()
    _clear_mail_events()
    admin_email = f"mail-admin-{uuid.uuid4().hex[:8]}@hdbaseline.com"
    try:
        _set_mail_env(
            monkeypatch,
            key="re_test_key",
            from_email="Baseline <noreply@baseline.app>",
            base_url="https://hdbaseline.com",
        )
        db = SessionLocal()
        try:
            admin = User(
                email=admin_email,
                display_name="Mail Admin",
                auth_provider="password",
                subscription_tier="biohacker_pro",
                biohacking_enabled=True,
                is_admin=True,
                password_hash=hash_password("password123"),
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
            admin_id = admin.id
            token = create_session(db, admin)
        finally:
            db.close()

        headers = {"Authorization": f"Bearer {token}"}
        with TestClient(app) as c:
            before = c.get(f"/admin/overview/pulse?actor_user_id={admin_id}", headers=headers)
            assert before.status_code == 200, before.text
            dau_before = before.json()["dau_today"]
            wau_before = before.json()["wau"]

            fail_res = MagicMock()
            fail_res.status_code = 403
            fail_res.json.return_value = {
                "name": "validation_error",
                "message": "The baseline.app domain is not verified.",
            }
            ok_res = MagicMock()
            ok_res.status_code = 200
            with patch("app.mail.httpx.post", side_effect=[fail_res, ok_res]):
                send_password_reset_email(
                    to_email="one@hdbaseline.com",
                    reset_url="https://hdbaseline.com/reset-password?token=1",
                )
                send_password_reset_email(
                    to_email="two@hdbaseline.com",
                    reset_url="https://hdbaseline.com/reset-password?token=2",
                )

            after = c.get(f"/admin/overview/pulse?actor_user_id={admin_id}", headers=headers)
            assert after.status_code == 200, after.text
            body = after.json()
            assert body["dau_today"] == dau_before
            assert body["wau"] == wau_before
            mh = body["mail_health"]
            assert mh is not None
            assert mh["status"] == "warning"
            assert mh["from_domain"] == "baseline.app"
            assert mh["sent_7d"] >= 1
            assert mh["failed_7d"] >= 1
            assert mh["last_failure_status"] == 403
            assert "validation_error" in (mh["last_failure_reason"] or "")
    finally:
        _clear_mail_events()
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.email == admin_email).first()
            if u:
                db.delete(u)
                db.commit()
        finally:
            db.close()
        get_settings.cache_clear()


def test_reset_password_over_72_bytes_preserves_token():
    init_db()
    email = f"pw72-{uuid.uuid4().hex[:8]}@example.com"
    db = SessionLocal()
    try:
        user = User(
            email=email,
            display_name="PW72",
            auth_provider="password",
            subscription_tier="biohacker_pro",
            biohacking_enabled=True,
            password_hash=hash_password("initialpw1"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        raw_token = create_password_reset_token(db, user)
    finally:
        db.close()

    try:
        with TestClient(app) as c:
            too_long = c.post(
                "/auth/reset-password",
                json={"token": raw_token, "password": "a" * 80},
            )
            assert too_long.status_code == 400
            assert "72 bytes" in too_long.json()["detail"]

            ok = c.post(
                "/auth/reset-password",
                json={"token": raw_token, "password": "validnewpassword1"},
            )
            assert ok.status_code == 200, ok.text
            assert "access_token" in ok.json()
    finally:
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.email == email).first()
            if u:
                db.delete(u)
                db.commit()
        finally:
            db.close()
