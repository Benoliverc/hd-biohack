"""Optional LLM coaching copy on top of deterministic protocol JSON."""
from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from ..config import get_settings

logger = logging.getLogger(__name__)


SYSTEM = (
    "You are a concise Human Design + wellness coach. "
    "Rewrite the given structured protocol into short, practical coaching copy. "
    "Do not invent new supplements. Do not give medical diagnoses. "
    "Keep under 180 words. Include a one-line disclaimer that this is not medical advice."
)


_LLM_STRIP_KEYS = frozenset({"notes", "note", "dose"})


def _sanitize_protocol_for_llm(obj: Any) -> Any:
    """Recursively drop user free-text fields before sending protocol JSON to an LLM."""
    if isinstance(obj, dict):
        return {
            k: _sanitize_protocol_for_llm(v)
            for k, v in obj.items()
            if str(k).lower() not in _LLM_STRIP_KEYS
        }
    if isinstance(obj, list):
        return [_sanitize_protocol_for_llm(item) for item in obj]
    return obj


def maybe_synthesize(protocol: dict[str, Any], *, user_id: int | None = None) -> dict[str, Any]:
    settings = get_settings()
    if not settings.llm_api_key or not settings.llm_provider:
        return protocol

    if user_id is not None:
        from fastapi import HTTPException
        from ..session_auth import rate_limit

        try:
            rate_limit(f"llm-synth:{user_id}", limit=10, window_sec=86400, protected=True)
        except HTTPException:
            return {**protocol, "coaching_copy_error": "daily_quota_exceeded"}

    provider = settings.llm_provider.lower().strip()
    sanitized = _sanitize_protocol_for_llm(protocol)
    try:
        text = _call_llm(provider, settings.llm_api_key, sanitized)
        protocol = {**protocol, "coaching_copy": text, "source": f"rules+{provider}"}
    except Exception as exc:  # noqa: BLE001
        logger.warning("LLM coaching synthesis failed (%s): %s", provider, type(exc).__name__)
        protocol = {**protocol, "coaching_copy_error": "synthesis_unavailable"}
    return protocol


def _call_llm(provider: str, api_key: str, protocol: dict[str, Any]) -> str:
    user = "Protocol JSON:\n" + json.dumps(protocol, indent=2)[:6000]
    if provider == "openai":
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {api_key}"}
        body = {
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": user},
            ],
            "temperature": 0.4,
        }
        with httpx.Client(timeout=15) as client:
            r = client.post(url, headers=headers, json=body)
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]
    if provider == "anthropic":
        url = "https://api.anthropic.com/v1/messages"
        headers = {
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }
        body = {
            "model": "claude-3-5-haiku-latest",
            "max_tokens": 400,
            "system": SYSTEM,
            "messages": [{"role": "user", "content": user}],
        }
        with httpx.Client(timeout=15) as client:
            r = client.post(url, headers=headers, json=body)
            r.raise_for_status()
            return r.json()["content"][0]["text"]
    if provider == "xai":
        url = "https://api.x.ai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {api_key}"}
        body = {
            "model": "grok-2-latest",
            "messages": [
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": user},
            ],
            "temperature": 0.4,
        }
        with httpx.Client(timeout=15) as client:
            r = client.post(url, headers=headers, json=body)
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]
    raise ValueError(f"Unknown LLM_PROVIDER: {provider}")
