"""Transactional email via Resend (password reset only)."""

from __future__ import annotations

import html
import logging
import re
from email.utils import parseaddr
from typing import Any
from urllib.parse import urlsplit

import httpx

from .config import get_settings

logger = logging.getLogger("hd_biohack.mail")

_EMAIL_TOKEN_RE = re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]+")
_LOCALHOST_HOSTS = frozenset({"localhost", "127.0.0.1", "0.0.0.0", "::1"})
_RESET_URL_PLACEHOLDER = "__RESET_URL__"

_PASSWORD_RESET_HTML_EN = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reset your Baseline password</title>
</head>
<body style="margin:0;padding:0;background:#f7f6f2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f2;">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #ddd8ce;border-radius:16px;">
        <tr>
          <td align="center" style="padding:36px 32px 8px;">
            <img src="https://hdbaseline.com/apple-icon.png" width="64" height="64" alt="Baseline" style="display:block;border-radius:14px;">
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:12px 32px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#1c201d;">
            Reset your password
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:12px 36px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#5e645c;">
            Choose a new password for your Baseline account.
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:28px 32px 8px;">
            <a href="__RESET_URL__" style="display:inline-block;background:#3a5642;color:#f7f6f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;font-weight:600;text-decoration:none;padding:14px 28px;border-radius:999px;">Choose a new password</a>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 36px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#82877e;">
            This link expires in 60 minutes and can only be used once.
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 0;">
            <div style="border-top:1px solid #efece4;font-size:0;line-height:0;">&nbsp;</div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 36px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#82877e;">
            If you did not ask for a reset, you can ignore this email. Your password will stay the same.
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
        <tr>
          <td align="center" style="padding:18px 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#82877e;">
            Baseline · <a href="https://hdbaseline.com" style="color:#4a6b53;text-decoration:none;">hdbaseline.com</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
"""

_PASSWORD_RESET_HTML_NL = """<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Stel een nieuw wachtwoord in voor Baseline</title>
</head>
<body style="margin:0;padding:0;background:#f7f6f2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f2;">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #ddd8ce;border-radius:16px;">
        <tr>
          <td align="center" style="padding:36px 32px 8px;">
            <img src="https://hdbaseline.com/apple-icon.png" width="64" height="64" alt="Baseline" style="display:block;border-radius:14px;">
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:12px 32px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#1c201d;">
            Stel een nieuw wachtwoord in
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:12px 36px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#5e645c;">
            Kies een nieuw wachtwoord voor je Baseline-account.
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:28px 32px 8px;">
            <a href="__RESET_URL__" style="display:inline-block;background:#3a5642;color:#f7f6f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;font-weight:600;text-decoration:none;padding:14px 28px;border-radius:999px;">Kies een nieuw wachtwoord</a>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 36px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#82877e;">
            Deze link verloopt over 60 minuten en kan maar één keer worden gebruikt.
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 0;">
            <div style="border-top:1px solid #efece4;font-size:0;line-height:0;">&nbsp;</div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 36px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#82877e;">
            Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren. Je wachtwoord blijft hetzelfde.
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
        <tr>
          <td align="center" style="padding:18px 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#82877e;">
            Baseline · <a href="https://hdbaseline.com" style="color:#4a6b53;text-decoration:none;">hdbaseline.com</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
"""


_PASSWORD_RESET_HTML_ES = """<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Restablece tu contraseña de Baseline</title>
</head>
<body style="margin:0;padding:0;background:#f7f6f2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f2;">
  <tr>
    <td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #ddd8ce;border-radius:16px;">
        <tr>
          <td align="center" style="padding:36px 32px 8px;">
            <img src="https://hdbaseline.com/apple-icon.png" width="64" height="64" alt="Baseline" style="display:block;border-radius:14px;">
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:12px 32px 0;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#1c201d;">
            Restablece tu contraseña
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:12px 36px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#5e645c;">
            Elige una nueva contraseña para tu cuenta de Baseline.
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:28px 32px 8px;">
            <a href="__RESET_URL__" style="display:inline-block;background:#3a5642;color:#f7f6f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;font-weight:600;text-decoration:none;padding:14px 28px;border-radius:999px;">Elegir nueva contraseña</a>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 36px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#82877e;">
            Este enlace vence en 60 minutos y solo se puede usar una vez.
          </td>
        </tr>
        <tr>
          <td style="padding:28px 32px 0;">
            <div style="border-top:1px solid #efece4;font-size:0;line-height:0;">&nbsp;</div>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:16px 36px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#82877e;">
            Si no pediste este cambio, puedes ignorar este correo. Tu contraseña seguirá siendo la misma.
          </td>
        </tr>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
        <tr>
          <td align="center" style="padding:18px 16px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#82877e;">
            Baseline · <a href="https://hdbaseline.com" style="color:#4a6b53;text-decoration:none;">hdbaseline.com</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
"""


def _password_reset_html(*, reset_url: str, lang: str) -> str:
    """Render the approved password reset HTML with the real reset URL."""
    if lang == "nl":
        template = _PASSWORD_RESET_HTML_NL
    elif lang == "es":
        template = _PASSWORD_RESET_HTML_ES
    else:
        template = _PASSWORD_RESET_HTML_EN
    return template.replace(_RESET_URL_PLACEHOLDER, html.escape(reset_url, quote=True))


def _extract_email_domain(from_addr: str) -> str:
    _, addr = parseaddr(from_addr or "")
    if "@" not in addr:
        return ""
    domain = addr.rsplit("@", 1)[-1].strip().lower()
    return domain if "." in domain or domain == "localhost" else ""


def _safe_resend_error(res: httpx.Response) -> tuple[str, str]:
    err_name = ""
    err_msg = ""
    try:
        data = res.json()
    except Exception:  # noqa: BLE001
        data = None
    if isinstance(data, dict):
        raw_name = data.get("name") or data.get("type") or ""
        raw_msg = data.get("message") or data.get("error") or ""
        err_name = " ".join(str(raw_name).split())[:64]
        err_msg = " ".join(str(raw_msg).split())
    elif getattr(res, "text", None):
        err_msg = " ".join(str(res.text).split())
    if err_msg:
        err_msg = _EMAIL_TOKEN_RE.sub("[redacted-email]", err_msg)[:160]
    return err_name, err_msg


def mail_config_status() -> dict[str, Any]:
    """Return non-secret diagnostics for password-reset mail configuration."""
    settings = get_settings()
    configured = bool((settings.resend_api_key or "").strip())
    from_addr = (settings.resend_from_email or "").strip() or "Baseline <onboarding@resend.dev>"
    from_domain = _extract_email_domain(from_addr)
    frontend_base_url = (settings.frontend_base_url or "").strip().rstrip("/") or "http://localhost:3000"
    host = (urlsplit(frontend_base_url).hostname or "").strip().lower()
    frontend_is_localhost = host in _LOCALHOST_HOSTS or host.endswith(".local")

    warnings: list[str] = []
    if not configured:
        warnings.append("RESEND_API_KEY is not set; password reset emails are skipped.")
    if from_domain == "resend.dev":
        warnings.append("RESEND_FROM_EMAIL uses onboarding@resend.dev (sandbox only).")
    elif from_domain == "baseline.app":
        warnings.append("RESEND_FROM_EMAIL uses baseline.app (unverified domain; switch to hdbaseline.com).")
    elif not from_domain:
        warnings.append("RESEND_FROM_EMAIL is not a valid sender address.")
    if frontend_is_localhost:
        warnings.append("FRONTEND_BASE_URL points to localhost; reset links will not work for remote users.")

    if not configured:
        status = "unconfigured"
    elif warnings:
        status = "warning"
    else:
        status = "ready"

    return {
        "status": status,
        "configured": configured,
        "from_domain": from_domain,
        "frontend_base_url": frontend_base_url,
        "warnings": warnings,
    }


def _record_mail_event(event_type: str, metadata: dict[str, Any]) -> None:
    try:
        from .usage import record_usage_event

        record_usage_event(user_id=None, email="", event_type=event_type, metadata=metadata)
    except Exception:  # noqa: BLE001
        logger.warning("password_reset_mail_telemetry_failed type=%s", event_type, exc_info=False)


def send_password_reset_email(*, to_email: str, reset_url: str, locale: str = "en") -> bool:
    """Send reset mail. Returns True if accepted by Resend.

    Missing API key -> no-op success path (caller still returns generic message).
    Never logs the recipient address, API key, or reset URL.
    """
    settings = get_settings()
    key = (settings.resend_api_key or "").strip()
    from_addr = (settings.resend_from_email or "").strip() or "Baseline <onboarding@resend.dev>"
    from_domain = _extract_email_domain(from_addr)
    if not key:
        logger.warning(
            "password_reset_mail_skipped reason=missing_resend_api_key from_domain=%s",
            from_domain or "unknown",
        )
        _record_mail_event(
            "password_reset_failed",
            {"status": 0, "from_domain": from_domain, "error_name": "missing_resend_api_key"},
        )
        return False
    raw_locale = (locale or "").strip().lower()
    lang = "nl" if raw_locale.startswith("nl") else "es" if raw_locale.startswith("es") else "en"
    if lang == "nl":
        subject = "Stel een nieuw wachtwoord in voor Baseline"
        text = (
            "Kies een nieuw wachtwoord voor je Baseline-account:\n\n"
            f"{reset_url}\n\n"
            "Deze link verloopt over 60 minuten en kan maar één keer worden gebruikt. "
            "Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren."
        )
    elif lang == "es":
        subject = "Restablece tu contraseña de Baseline"
        text = (
            "Elige una nueva contraseña para tu cuenta de Baseline:\n\n"
            f"{reset_url}\n\n"
            "Este enlace vence en 60 minutos y solo se puede usar una vez. "
            "Si no pediste este cambio, puedes ignorar este correo."
        )
    else:
        subject = "Reset your Baseline password"
        text = (
            "Choose a new password for Baseline:\n\n"
            f"{reset_url}\n\n"
            "This link expires soon and can only be used once. "
            "If you did not ask for a reset, you can ignore this email."
        )
    payload = {
        "from": from_addr,
        "to": [to_email],
        "subject": subject,
        "text": text,
        "html": _password_reset_html(reset_url=reset_url, lang=lang),
    }
    try:
        res = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json=payload,
            timeout=15.0,
        )
        if res.status_code >= 400:
            err_name, err_msg = _safe_resend_error(res)
            logger.warning(
                "password_reset_mail_failed status=%s from_domain=%s error_name=%s error=%s",
                res.status_code,
                from_domain or "unknown",
                err_name or "http_error",
                err_msg or "none",
            )
            _record_mail_event(
                "password_reset_failed",
                {
                    "status": res.status_code,
                    "from_domain": from_domain,
                    "error_name": err_name or "http_error",
                    "error": err_msg,
                },
            )
            return False
        _record_mail_event(
            "password_reset_sent",
            {"status": res.status_code, "from_domain": from_domain},
        )
        return True
    except Exception as exc:
        logger.warning(
            "password_reset_mail_failed reason=transport exc=%s from_domain=%s",
            type(exc).__name__,
            from_domain or "unknown",
            exc_info=False,
        )
        _record_mail_event(
            "password_reset_failed",
            {"status": 0, "from_domain": from_domain, "error_name": type(exc).__name__},
        )
        return False
