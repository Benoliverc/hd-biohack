"""Single shared Pro / biohacking entitlement helper."""

from __future__ import annotations

from .config import get_settings


def user_has_biohacking(user) -> bool:
    """Pro entitlements for Protocols / Soul / People.

    BETA_FULL_ACCESS (default on during early access) grants Pro to every signed-in
    user without rewriting subscription_tier. Flip BETA_FULL_ACCESS=false to enforce
    stored Free/Pro plans strictly.
    """
    if get_settings().beta_full_access:
        return True
    return bool(
        getattr(user, "biohacking_enabled", False)
        or getattr(user, "subscription_tier", None) == "biohacker_pro"
    )
