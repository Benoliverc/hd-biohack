"""Deep multi-user integration tests for Soul Link Sharing (SQLite + Postgres 16)."""

from __future__ import annotations

import os
import sys
import uuid
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

os.environ["SEED_DEV_USERS"] = "false"
if not os.environ.get("DATABASE_URL") and "SQLITE_PATH" not in os.environ:
    _fallback_db = Path("/tmp/hd-biohack-test-soul-link-integration.db")
    _fallback_db.unlink(missing_ok=True)
    os.environ["SQLITE_PATH"] = str(_fallback_db)

from app.config import get_settings

get_settings.cache_clear()

import pytest
from fastapi.testclient import TestClient

from app import session_auth
from app.api.routes import _RAW_BIRTH_KEYS, MAX_CHARTS_PER_USER
from app.database import SessionLocal, init_db
from app.main import app
from app.models import SoulConnection, SoulInvite, User

BIRTH_ALICE = {
    "birth_date": "1990-05-14",
    "birth_time": "09:30",
    "birth_city": "Amsterdam, Netherlands",
    "lat": 52.3676,
    "lon": 4.9041,
}

BIRTH_BOB = {
    "birth_date": "1988-11-22",
    "birth_time": "18:15",
    "birth_city": "Rotterdam, Netherlands",
    "lat": 51.9244,
    "lon": 4.4777,
}

BIRTH_ALT = {
    "birth_date": "1985-01-12",
    "birth_time": "04:05",
    "birth_city": "Groningen, Netherlands",
    "lat": 53.2194,
    "lon": 6.5665,
}

BIRTH_CAROL = {
    "birth_date": "1994-03-08",
    "birth_time": "06:45",
    "birth_city": "Utrecht, Netherlands",
    "lat": 52.0907,
    "lon": 5.1214,
}


@pytest.fixture(autouse=True)
def _isolate_env_and_rates():
    prev_beta = os.environ.get("BETA_FULL_ACCESS")
    os.environ["BETA_FULL_ACCESS"] = "false"
    get_settings.cache_clear()
    with session_auth._rate_lock:
        session_auth._rate.clear()
        session_auth._rate_windows.clear()
    init_db()
    yield
    if prev_beta is None:
        os.environ.pop("BETA_FULL_ACCESS", None)
    else:
        os.environ["BETA_FULL_ACCESS"] = prev_beta
    get_settings.cache_clear()


def _uniq_email(prefix: str) -> str:
    return f"{prefix}.{uuid.uuid4().hex[:8]}@example.com"


def _register(
    client: TestClient,
    prefix: str,
    *,
    password: str = "password123",
    first_name: str | None = None,
    preferred_locale: str | None = None,
) -> tuple[dict[str, str], dict[str, Any], str]:
    email = _uniq_email(prefix)
    payload: dict[str, Any] = {"email": email, "password": password}
    if first_name is not None:
        payload["first_name"] = first_name
    if preferred_locale is not None:
        payload["preferred_locale"] = preferred_locale
    r = client.post("/auth/register", json=payload)
    assert r.status_code == 200, r.text
    body = r.json()
    return {"Authorization": f"Bearer {body['access_token']}"}, body["user"], email


def _set_tier(user_id: int, pro: bool) -> None:
    db = SessionLocal()
    try:
        u = db.get(User, user_id)
        assert u is not None
        u.subscription_tier = "biohacker_pro" if pro else "free"
        u.biohacking_enabled = pro
        db.commit()
    finally:
        db.close()


def _save_me(client: TestClient, headers: dict[str, str], birth: dict[str, Any]) -> int:
    r = client.post(
        "/chart/calculate",
        json={**birth, "save": True, "label": "Me", "slot_kind": "self", "role": "self"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    return int(r.json()["natal_chart_id"])


def _save_manual_friend(
    client: TestClient,
    headers: dict[str, str],
    label: str,
    birth: dict[str, Any] | None = None,
) -> int:
    r = client.post(
        "/chart/calculate",
        json={
            **(birth or BIRTH_CAROL),
            "save": True,
            "label": label,
            "slot_kind": "friend",
            "role": "person",
        },
        headers=headers,
    )
    assert r.status_code == 200, r.text
    return int(r.json()["natal_chart_id"])


def _collect_dict_keys(obj: Any) -> set[str]:
    found: set[str] = set()
    if isinstance(obj, dict):
        for k, v in obj.items():
            found.add(str(k))
            found.update(_collect_dict_keys(v))
    elif isinstance(obj, list):
        for item in obj:
            found.update(_collect_dict_keys(item))
    return found


def _count_connections_between(user_a_id: int, user_b_id: int) -> int:
    db = SessionLocal()
    try:
        return (
            db.query(SoulConnection)
            .filter(
                (
                    (SoulConnection.requester_user_id == user_a_id)
                    & (SoulConnection.recipient_user_id == user_b_id)
                )
                | (
                    (SoulConnection.requester_user_id == user_b_id)
                    & (SoulConnection.recipient_user_id == user_a_id)
                )
            )
            .count()
        )
    finally:
        db.close()


def _set_beta_full_access(enabled: bool) -> None:
    os.environ["BETA_FULL_ACCESS"] = "true" if enabled else "false"
    get_settings.cache_clear()


def test_guest_meet_signup_sync_all_contexts_and_live_updates():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.int", first_name="Alice")
        _set_tier(alice["id"], True)
        alice_me = _save_me(client, alice_h, BIRTH_ALICE)
        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]

        # Public lookup
        pub = client.get(f"/soul/invites/{alice_code}")
        assert pub.status_code == 200, pub.text
        assert pub.json()["sender_name"] == "Alice"
        assert pub.json()["status"] == "active"

        # Invalid guest preview inputs -> 422
        assert (
            client.post(
                f"/soul/invites/{alice_code}/preview",
                json={"birth_city": "Rotterdam", "lat": 51.9, "lon": 4.4, "birth_time": "10:00"},
            ).status_code
            == 422
        )
        assert (
            client.post(
                f"/soul/invites/{alice_code}/preview",
                json={"birth_date": "1988-11-22", "birth_time": "10:00"},
            ).status_code
            == 422
        )
        assert (
            client.post(
                f"/soul/invites/{alice_code}/preview",
                json={
                    "birth_date": "1988-11-22",
                    "birth_city": "Nowhere",
                    "lat": 120.0,
                    "lon": 4.4,
                    "birth_time": "10:00",
                },
            ).status_code
            == 422
        )
        assert (
            client.post(
                f"/soul/invites/{alice_code}/preview",
                json={**BIRTH_BOB, "birth_time": "", "time_unknown": False},
            ).status_code
            == 422
        )

        # Known-time and unknown-time guest previews
        prev_known = client.post(
            f"/soul/invites/{alice_code}/preview",
            json={**BIRTH_BOB, "time_unknown": False, "guest_name": "Bram"},
        )
        assert prev_known.status_code == 200, prev_known.text
        assert prev_known.json()["time_unknown"] is False
        assert len(prev_known.json()["spectrums"]) == 3

        prev_unknown = client.post(
            f"/soul/invites/{alice_code}/preview",
            json={
                "birth_date": BIRTH_BOB["birth_date"],
                "birth_city": BIRTH_BOB["birth_city"],
                "lat": BIRTH_BOB["lat"],
                "lon": BIRTH_BOB["lon"],
                "time_unknown": True,
            },
        )
        assert prev_unknown.status_code == 200, prev_unknown.text
        assert prev_unknown.json()["time_unknown"] is True

        # Guest signs up with first_name + preferred_locale="nl", saves Me chart, accepts
        bram_h, bram, _ = _register(
            client,
            "bram.int",
            first_name="Bram",
            preferred_locale="nl",
        )
        assert bram["preferred_locale"] == "nl"
        bram_me = _save_me(client, bram_h, BIRTH_BOB)
        acc = client.post(f"/soul/invites/{alice_code}/accept", headers=bram_h)
        assert acc.status_code == 200, acc.text
        conn_id = acc.json()["connection_id"]
        vid = acc.json()["virtual_chart_id"]
        assert vid == -conn_id
        assert acc.json()["status"] == "pending"

        bram_conns = client.get("/soul/connections", headers=bram_h).json()
        assert len(bram_conns["connected"]) == 1
        assert bram_conns["connected"][0]["id"] == vid
        assert bram_conns["connected"][0]["slot_kind"] == "friend"
        assert bram_conns["connected"][0]["source"] == "linked"
        assert bram_conns["connected"][0]["label"] == "Alice"

        # All 3 contexts work for Bram immediately
        for ctx in ("life", "work", "play"):
            r = client.post(
                "/soul/sync",
                json={
                    "user_id": bram["id"],
                    "self_chart_id": bram_me,
                    "friend_chart_id": vid,
                    "context": ctx,
                },
                headers=bram_h,
            )
            assert r.status_code == 200, f"{ctx}: {r.text}"
            assert r.json()["context"] == ctx

        # Alice approves, toggles partner ONLY on her side
        approve = client.post(
            f"/soul/connections/{conn_id}/respond",
            json={"action": "approve"},
            headers=alice_h,
        )
        assert approve.status_code == 200, approve.text
        assert approve.json()["status"] == "accepted"

        role_patch = client.patch(
            f"/soul/connections/{conn_id}/role",
            json={"role": "partner"},
            headers=alice_h,
        )
        assert role_patch.status_code == 200 and role_patch.json()["role"] == "partner"

        alice_sync = client.post(
            "/soul/sync",
            json={
                "user_id": alice["id"],
                "self_chart_id": alice_me,
                "friend_chart_id": vid,
                "context": "life",
            },
            headers=alice_h,
        )
        assert alice_sync.status_code == 200, alice_sync.text
        assert alice_sync.json()["friend"]["role"] == "partner"
        assert alice_sync.json()["partner_overview"] is not None

        bram_sync = client.post(
            "/soul/sync",
            json={
                "user_id": bram["id"],
                "self_chart_id": bram_me,
                "friend_chart_id": vid,
                "context": "life",
            },
            headers=bram_h,
        )
        assert bram_sync.status_code == 200, bram_sync.text
        assert bram_sync.json()["friend"]["role"] == "person"
        assert bram_sync.json()["partner_overview"] is None

        # Live chart update propagates immediately to Alice's /soul/connections and /soul/sync
        old_profile = alice_sync.json()["friend"]["profile"]
        upd = client.post(
            "/chart/calculate",
            json={
                **BIRTH_ALT,
                "natal_chart_id": bram_me,
                "save": True,
                "label": "Me",
                "slot_kind": "self",
                "role": "self",
            },
            headers=bram_h,
        )
        assert upd.status_code == 200, upd.text
        new_profile = upd.json()["chart"]["profile"]
        new_type = upd.json()["chart"]["type"]
        assert new_profile != old_profile

        alice_list = client.get("/soul/connections", headers=alice_h).json()
        assert alice_list["connected"][0]["profile"] == new_profile
        assert alice_list["connected"][0]["type"] == new_type

        alice_sync_live = client.post(
            "/soul/sync",
            json={
                "user_id": alice["id"],
                "self_chart_id": alice_me,
                "friend_chart_id": vid,
                "context": "life",
            },
            headers=alice_h,
        )
        assert alice_sync_live.status_code == 200
        assert alice_sync_live.json()["friend"]["profile"] == new_profile
        assert alice_sync_live.json()["friend"]["type"] == new_type


def test_pause_and_reset_keep_existing_connections_working():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.pr", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.pr", first_name="Bob")
        carol_h, carol, _ = _register(client, "carol.pr", first_name="Carol")
        for uid in (alice["id"], bob["id"], carol["id"]):
            _set_tier(uid, True)
        alice_me = _save_me(client, alice_h, BIRTH_ALICE)
        bob_me = _save_me(client, bob_h, BIRTH_BOB)
        _save_me(client, carol_h, BIRTH_CAROL)

        code_1 = client.get("/soul/invite", headers=alice_h).json()["code"]
        acc = client.post(f"/soul/invites/{code_1}/accept", headers=bob_h)
        assert acc.status_code == 200
        conn_id = acc.json()["connection_id"]
        vid = acc.json()["virtual_chart_id"]
        assert (
            client.post(
                f"/soul/connections/{conn_id}/respond",
                json={"action": "approve"},
                headers=alice_h,
            ).status_code
            == 200
        )

        # Pause link: blocks NEW previews/accepts, preserves existing connection
        assert (
            client.patch("/soul/invite", json={"status": "paused"}, headers=alice_h).status_code
            == 200
        )
        assert (
            client.post(
                f"/soul/invites/{code_1}/preview",
                json={**BIRTH_CAROL, "time_unknown": False},
            ).status_code
            == 409
        )
        assert (
            client.post(f"/soul/invites/{code_1}/accept", headers=carol_h).status_code == 409
        )
        assert len(client.get("/soul/connections", headers=alice_h).json()["connected"]) == 1
        assert len(client.get("/soul/connections", headers=bob_h).json()["connected"]) == 1
        assert (
            client.post(
                "/soul/sync",
                json={
                    "user_id": alice["id"],
                    "self_chart_id": alice_me,
                    "friend_chart_id": vid,
                    "context": "life",
                },
                headers=alice_h,
            ).status_code
            == 200
        )

        # Resume + Reset: old code 404, new code works for Carol, Alice-Bob still synced
        rot = client.patch(
            "/soul/invite",
            json={"status": "active", "reset": True},
            headers=alice_h,
        )
        assert rot.status_code == 200
        code_2 = rot.json()["code"]
        assert code_2 != code_1
        assert client.get(f"/soul/invites/{code_1}").status_code == 404
        assert client.post(f"/soul/invites/{code_2}/accept", headers=carol_h).status_code == 200
        assert (
            client.post(
                "/soul/sync",
                json={
                    "user_id": bob["id"],
                    "self_chart_id": bob_me,
                    "friend_chart_id": vid,
                    "context": "work",
                },
                headers=bob_h,
            ).status_code
            == 200
        )


def test_ignore_blocks_respam_and_allows_owner_reverse_accept():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.ign", first_name="Alice")
        carol_h, carol, _ = _register(client, "carol.ign", first_name="Carol")
        _set_tier(alice["id"], True)
        _set_tier(carol["id"], True)
        alice_me = _save_me(client, alice_h, BIRTH_ALICE)
        carol_me = _save_me(client, carol_h, BIRTH_CAROL)

        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        carol_code = client.get("/soul/invite", headers=carol_h).json()["code"]

        acc = client.post(f"/soul/invites/{alice_code}/accept", headers=carol_h)
        assert acc.status_code == 200
        conn_id = acc.json()["connection_id"]
        vid = acc.json()["virtual_chart_id"]

        ign = client.post(
            f"/soul/connections/{conn_id}/respond",
            json={"action": "ignore"},
            headers=alice_h,
        )
        assert ign.status_code == 200 and ign.json()["status"] == "ignored"

        # Carol loses visibility and CANNOT re-spam Alice's pending banner
        assert client.get("/soul/connections", headers=carol_h).json()["connected"] == []
        assert (
            client.post(
                "/soul/sync",
                json={
                    "user_id": carol["id"],
                    "self_chart_id": carol_me,
                    "friend_chart_id": vid,
                    "context": "life",
                },
                headers=carol_h,
            ).status_code
            == 404
        )
        respam = client.post(f"/soul/invites/{alice_code}/accept", headers=carol_h)
        assert respam.status_code == 403, respam.text
        assert client.get("/soul/connections", headers=alice_h).json()["pending"] == []

        # Alice later actively accepting Carol's invite upgrades the row cleanly
        rev = client.post(f"/soul/invites/{carol_code}/accept", headers=alice_h)
        assert rev.status_code == 200, rev.text
        assert rev.json()["status"] == "accepted"
        assert rev.json()["connection_id"] == conn_id
        assert _count_connections_between(alice["id"], carol["id"]) == 1
        assert len(client.get("/soul/connections", headers=alice_h).json()["connected"]) == 1
        assert len(client.get("/soul/connections", headers=carol_h).json()["connected"]) == 1
        assert (
            client.post(
                "/soul/sync",
                json={
                    "user_id": alice["id"],
                    "self_chart_id": alice_me,
                    "friend_chart_id": vid,
                    "context": "life",
                },
                headers=alice_h,
            ).status_code
            == 200
        )


def test_reverse_mutual_accept_upgrades_pending_without_duplicates():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.mut", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.mut", first_name="Bob")
        _set_tier(alice["id"], True)
        _set_tier(bob["id"], True)
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)

        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        bob_code = client.get("/soul/invite", headers=bob_h).json()["code"]

        first = client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h)
        assert first.status_code == 200 and first.json()["status"] == "pending"
        conn_id = first.json()["connection_id"]

        second = client.post(f"/soul/invites/{bob_code}/accept", headers=alice_h)
        assert second.status_code == 200, second.text
        assert second.json()["status"] == "accepted"
        assert second.json()["connection_id"] == conn_id
        assert _count_connections_between(alice["id"], bob["id"]) == 1
        assert client.get("/soul/connections", headers=alice_h).json()["pending"] == []
        assert len(client.get("/soul/connections", headers=alice_h).json()["connected"]) == 1
        assert len(client.get("/soul/connections", headers=bob_h).json()["connected"]) == 1


def test_ten_slot_cap_across_approve_accept_and_manual_charts():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.cap", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.cap", first_name="Bob")
        dave_h, dave, _ = _register(client, "dave.cap", first_name="Dave")
        for uid in (alice["id"], bob["id"], dave["id"]):
            _set_tier(uid, True)
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)
        _save_me(client, dave_h, BIRTH_CAROL)

        # Fill Alice to 10/10 (1 Me + 9 manual friends)
        manual_ids = [
            _save_manual_friend(client, alice_h, f"Friend {i}")
            for i in range(MAX_CHARTS_PER_USER - 1)
        ]
        assert len(manual_ids) == MAX_CHARTS_PER_USER - 1

        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        bob_code = client.get("/soul/invite", headers=bob_h).json()["code"]

        # Bob accepting Alice's link still succeeds (does NOT fill Alice's slots yet)
        acc = client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h)
        assert acc.status_code == 200, acc.text
        conn_id = acc.json()["connection_id"]

        # Alice approving while at 10/10 returns 400 and keeps Bob pending
        blocked = client.post(
            f"/soul/connections/{conn_id}/respond",
            json={"action": "approve"},
            headers=alice_h,
        )
        assert blocked.status_code == 400, blocked.text
        assert len(client.get("/soul/connections", headers=alice_h).json()["pending"]) == 1

        # Alice frees 1 slot -> approve succeeds (now 1 Me + 8 manual + 1 linked = 10/10)
        del_r = client.delete(
            f"/charts/{manual_ids[0]}",
            params={"user_id": alice["id"]},
            headers=alice_h,
        )
        assert del_r.status_code == 200, del_r.text
        ok_approve = client.post(
            f"/soul/connections/{conn_id}/respond",
            json={"action": "approve"},
            headers=alice_h,
        )
        assert ok_approve.status_code == 200, ok_approve.text
        assert ok_approve.json()["status"] == "accepted"

        # Manual /chart/calculate counts the linked connection toward MAX_CHARTS_PER_USER
        over_manual = client.post(
            "/chart/calculate",
            json={
                **BIRTH_CAROL,
                "save": True,
                "label": "TooMany",
                "slot_kind": "friend",
                "role": "person",
            },
            headers=alice_h,
        )
        assert over_manual.status_code == 400, over_manual.text

        # Recipient Dave already at 10/10 gets 400 on /accept
        for i in range(MAX_CHARTS_PER_USER - 1):
            _save_manual_friend(client, dave_h, f"DaveFriend {i}")
        dave_blocked = client.post(f"/soul/invites/{bob_code}/accept", headers=dave_h)
        assert dave_blocked.status_code == 400, dave_blocked.text


def test_strict_idor_and_full_14_key_privacy_redaction_matrix():
    with TestClient(app) as client:
        alice_h, alice, alice_email = _register(client, "alice.sec", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.sec", first_name="Bob")
        eve_h, eve, _ = _register(client, "eve.sec", first_name="Eve")
        for uid in (alice["id"], bob["id"], eve["id"]):
            _set_tier(uid, True)
        alice_me = _save_me(client, alice_h, BIRTH_ALICE)
        bob_me = _save_me(client, bob_h, BIRTH_BOB)
        eve_me = _save_me(client, eve_h, BIRTH_CAROL)

        code = client.get("/soul/invite", headers=alice_h).json()["code"]
        acc = client.post(f"/soul/invites/{code}/accept", headers=bob_h)
        assert acc.status_code == 200
        conn_id = acc.json()["connection_id"]
        vid = acc.json()["virtual_chart_id"]

        # Recipient Bob cannot approve/ignore Alice's pending item
        assert (
            client.post(
                f"/soul/connections/{conn_id}/respond",
                json={"action": "approve"},
                headers=bob_h,
            ).status_code
            == 404
        )
        assert (
            client.post(
                f"/soul/connections/{conn_id}/respond",
                json={"action": "ignore"},
                headers=bob_h,
            ).status_code
            == 404
        )

        # Unrelated Eve gets 404 on every connection endpoint and /soul/sync
        assert (
            client.post(
                f"/soul/connections/{conn_id}/respond",
                json={"action": "approve"},
                headers=eve_h,
            ).status_code
            == 404
        )
        assert (
            client.patch(
                f"/soul/connections/{conn_id}/role",
                json={"role": "partner"},
                headers=eve_h,
            ).status_code
            == 404
        )
        assert client.delete(f"/soul/connections/{conn_id}", headers=eve_h).status_code == 404
        for self_id in (eve_me, alice_me):
            assert (
                client.post(
                    "/soul/sync",
                    json={
                        "user_id": eve["id"],
                        "self_chart_id": self_id,
                        "friend_chart_id": vid,
                        "context": "life",
                    },
                    headers=eve_h,
                ).status_code
                == 404
            )

        # Full 14-key privacy redaction check across all public/recipient responses
        assert len(_RAW_BIRTH_KEYS) == 14
        forbidden_values = (
            alice_email.lower(),
            "1990-05-14",
            "09:30",
            "amsterdam",
            "52.3676",
            "4.9041",
            "europe/amsterdam",
        )

        pub = client.get(f"/soul/invites/{code}")
        assert pub.status_code == 200
        assert not (_collect_dict_keys(pub.json()) & set(_RAW_BIRTH_KEYS))
        for val in forbidden_values:
            assert val not in pub.text.lower(), f"leaked {val} in public invite"

        prev = client.post(
            f"/soul/invites/{code}/preview",
            json={**BIRTH_BOB, "time_unknown": False},
        )
        assert prev.status_code == 200
        assert not (_collect_dict_keys(prev.json()) & set(_RAW_BIRTH_KEYS))
        for val in forbidden_values:
            assert val not in prev.text.lower(), f"leaked {val} in preview"

        bob_conns = client.get("/soul/connections", headers=bob_h)
        assert bob_conns.status_code == 200
        conn_row = bob_conns.json()["connected"][0]
        for top_key in ("birth_date", "birth_time", "birth_city", "lat", "lon", "timezone"):
            assert conn_row[top_key] is None, f"{top_key} must be None"
        assert not (_collect_dict_keys(conn_row["chart"]) & set(_RAW_BIRTH_KEYS))
        for val in forbidden_values:
            assert val not in bob_conns.text.lower(), f"leaked {val} in connections"

        bob_sync = client.post(
            "/soul/sync",
            json={
                "user_id": bob["id"],
                "self_chart_id": bob_me,
                "friend_chart_id": vid,
                "context": "life",
            },
            headers=bob_h,
        )
        assert bob_sync.status_code == 200, bob_sync.text
        assert not (_collect_dict_keys(bob_sync.json()) & set(_RAW_BIRTH_KEYS))
        for val in forbidden_values:
            assert val not in bob_sync.text.lower(), f"leaked {val} in sync"


def test_decision_3_beta_transition_and_free_first_invite():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.d3", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.d3", first_name="Bob")
        carol_h, carol, _ = _register(client, "carol.d3", first_name="Carol")
        for uid in (alice["id"], bob["id"], carol["id"]):
            _set_tier(uid, True)
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)
        _save_me(client, carol_h, BIRTH_CAROL)
        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        bob_code = client.get("/soul/invite", headers=bob_h).json()["code"]
        carol_code = client.get("/soul/invite", headers=carol_h).json()["code"]

        # While BETA_FULL_ACCESS=true, Free user Nora adds 2 linked + 1 manual (3 people)
        _set_beta_full_access(True)
        nora_h, nora, _ = _register(client, "nora.d3", first_name="Nora")
        assert nora["subscription_tier"] == "free"
        nora_me = _save_me(client, nora_h, BIRTH_ALT)
        a_acc = client.post(f"/soul/invites/{alice_code}/accept", headers=nora_h)
        b_acc = client.post(f"/soul/invites/{bob_code}/accept", headers=nora_h)
        assert a_acc.status_code == 200 and b_acc.status_code == 200
        manual_id = _save_manual_friend(client, nora_h, "Manual", BIRTH_CAROL)

        # Turn off beta -> Nora keeps 100% read, role toggle, and disconnect on all 3
        _set_beta_full_access(False)
        nora_conns = client.get("/soul/connections", headers=nora_h)
        assert nora_conns.status_code == 200
        assert len(nora_conns.json()["connected"]) == 2
        for target_id in (a_acc.json()["virtual_chart_id"], b_acc.json()["virtual_chart_id"], manual_id):
            s = client.post(
                "/soul/sync",
                json={
                    "user_id": nora["id"],
                    "self_chart_id": nora_me,
                    "friend_chart_id": target_id,
                    "context": "life",
                },
                headers=nora_h,
            )
            assert s.status_code == 200, s.text
        assert (
            client.patch(
                f"/soul/connections/{a_acc.json()['connection_id']}/role",
                json={"role": "partner"},
                headers=nora_h,
            ).status_code
            == 200
        )
        # Adding more (manual or linked) is blocked with 403
        assert (
            client.post(
                "/chart/calculate",
                json={
                    **BIRTH_BOB,
                    "save": True,
                    "label": "Blocked",
                    "slot_kind": "friend",
                    "role": "person",
                },
                headers=nora_h,
            ).status_code
            == 403
        )
        assert (
            client.post(f"/soul/invites/{carol_code}/accept", headers=nora_h).status_code == 403
        )
        # Disconnect still allowed
        assert (
            client.delete(
                f"/soul/connections/{b_acc.json()['connection_id']}",
                headers=nora_h,
            ).status_code
            == 200
        )

        # Brand-new 0-person Free user Sam under BETA_FULL_ACCESS=false CAN accept his 1st invite
        sam_h, sam, _ = _register(client, "sam.d3", first_name="Sam")
        sam_me = _save_me(client, sam_h, BIRTH_BOB)
        sam_first = client.post(f"/soul/invites/{alice_code}/accept", headers=sam_h)
        assert sam_first.status_code == 200, sam_first.text
        assert (
            client.post(
                "/soul/sync",
                json={
                    "user_id": sam["id"],
                    "self_chart_id": sam_me,
                    "friend_chart_id": sam_first.json()["virtual_chart_id"],
                    "context": "life",
                },
                headers=sam_h,
            ).status_code
            == 200
        )
        assert client.post(f"/soul/invites/{carol_code}/accept", headers=sam_h).status_code == 403


def test_idempotent_init_db_disconnect_reconnect_and_missing_me_chart():
    with TestClient(app) as client:
        alice_h, alice, _ = _register(client, "alice.edge", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.edge", first_name="Bob")
        _set_tier(alice["id"], True)
        _set_tier(bob["id"], True)
        alice_me = _save_me(client, alice_h, BIRTH_ALICE)

        # Bob has NO Me chart yet -> self_chart_ready=False and accept=400
        bob_inv = client.get("/soul/invite", headers=bob_h)
        assert bob_inv.status_code == 200
        assert bob_inv.json()["self_chart_ready"] is False
        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        assert client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h).status_code == 400

        # Save Bob Me chart -> connect -> idempotent init_db() twice with live rows
        bob_me = _save_me(client, bob_h, BIRTH_BOB)
        acc = client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h)
        assert acc.status_code == 200
        conn_id = acc.json()["connection_id"]
        init_db()
        init_db()
        db = SessionLocal()
        try:
            assert db.query(SoulInvite).filter(SoulInvite.user_id == alice["id"]).count() == 1
            assert db.get(SoulConnection, conn_id) is not None
        finally:
            db.close()

        # Disconnect allows clean reconnect afterwards
        assert client.delete(f"/soul/connections/{conn_id}", headers=bob_h).status_code == 200
        acc2 = client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h)
        assert acc2.status_code == 200, acc2.text
        assert acc2.json()["status"] == "pending"

        # Peer deleting their Me chart does not crash GET /soul/connections
        assert (
            client.delete(
                f"/charts/{alice_me}",
                params={"user_id": alice["id"]},
                headers=alice_h,
            ).status_code
            == 200
        )
        res = client.get("/soul/connections", headers=bob_h)
        assert res.status_code == 200, res.text
        assert res.json()["connected"] == []
        # Sync also returns 404 cleanly instead of 500
        assert (
            client.post(
                "/soul/sync",
                json={
                    "user_id": bob["id"],
                    "self_chart_id": bob_me,
                    "friend_chart_id": acc2.json()["virtual_chart_id"],
                    "context": "life",
                },
                headers=bob_h,
            ).status_code
            == 404
        )


def test_admin_soul_link_telemetry_insights_logbook_and_user_detail():
    with TestClient(app) as client:
        admin_h, admin, _ = _register(client, "admin.sl", first_name="Admin")
        db = SessionLocal()
        try:
            u = db.get(User, admin["id"])
            assert u is not None
            u.is_admin = True
            db.commit()
        finally:
            db.close()

        alice_h, alice, _ = _register(client, "alice.sl", first_name="Alice")
        bob_h, bob, _ = _register(client, "bob.sl", first_name="Bob")
        carol_h, carol, _ = _register(client, "carol.sl", first_name="Carol")
        for uid in (alice["id"], bob["id"], carol["id"]):
            _set_tier(uid, True)
        _save_me(client, alice_h, BIRTH_ALICE)
        _save_me(client, bob_h, BIRTH_BOB)
        _save_me(client, carol_h, BIRTH_CAROL)

        # Full funnel: Alice creates link -> anon guest preview -> Bob signed-in preview & accept
        # -> Alice approves -> Carol accepts & Alice ignores -> Bob creates and pauses his link
        alice_code = client.get("/soul/invite", headers=alice_h).json()["code"]
        assert (
            client.post(
                f"/soul/invites/{alice_code}/preview",
                json={**BIRTH_BOB, "time_unknown": False},
            ).status_code
            == 200
        )
        assert (
            client.post(
                f"/soul/invites/{alice_code}/preview",
                json={"use_my_chart": True},
                headers=bob_h,
            ).status_code
            == 200
        )
        bob_acc = client.post(f"/soul/invites/{alice_code}/accept", headers=bob_h)
        assert bob_acc.status_code == 200
        bob_conn_id = bob_acc.json()["connection_id"]
        assert (
            client.post(
                f"/soul/connections/{bob_conn_id}/respond",
                json={"action": "approve"},
                headers=alice_h,
            ).status_code
            == 200
        )
        carol_acc = client.post(f"/soul/invites/{alice_code}/accept", headers=carol_h)
        assert carol_acc.status_code == 200
        carol_conn_id = carol_acc.json()["connection_id"]
        assert (
            client.post(
                f"/soul/connections/{carol_conn_id}/respond",
                json={"action": "ignore"},
                headers=alice_h,
            ).status_code
            == 200
        )
        assert client.get("/soul/invite", headers=bob_h).status_code == 200
        assert (
            client.patch("/soul/invite", json={"status": "paused"}, headers=bob_h).status_code
            == 200
        )

        # Admin Insights soul_links block
        ins = client.get(
            "/admin/insights",
            params={"actor_user_id": admin["id"], "period": 30},
            headers=admin_h,
        )
        assert ins.status_code == 200, ins.text
        sl = ins.json()["soul_links"]
        assert sl["invites_created"] >= 2
        assert sl["previews_total"] >= 2
        assert sl["previews_guest"] >= 1
        assert sl["previews_signed_in"] >= 1
        assert sl["accepts"] >= 2
        assert sl["approvals"] >= 1
        assert sl["preview_to_accept_pct"] is not None
        assert sl["active_invites"] >= 1
        assert sl["paused_invites"] >= 1
        assert sl["connected_pairs"] >= 1
        assert sl["ignored_pairs"] >= 1
        assert sl["unique_sharers"] >= 2
        assert sl["unique_connected_users"] >= 2

        # Logbook group filter returns all 4 soul_* event types
        ev_sl = client.get(
            "/admin/usage/events",
            params={"actor_user_id": admin["id"], "event_type": "soul_link", "limit": 200},
            headers=admin_h,
        )
        assert ev_sl.status_code == 200, ev_sl.text
        seen_types = {row["event_type"] for row in ev_sl.json()["items"]}
        assert {
            "soul_invite_created",
            "soul_invite_previewed",
            "soul_invite_accepted",
            "soul_connection_approved",
        }.issubset(seen_types), f"missing event types in {seen_types}"

        # Default Logbook ("All") does NOT include soul_invite_previewed
        ev_all = client.get(
            "/admin/usage/events",
            params={"actor_user_id": admin["id"], "limit": 200},
            headers=admin_h,
        )
        assert ev_all.status_code == 200, ev_all.text
        all_types = {row["event_type"] for row in ev_all.json()["items"]}
        assert "soul_invite_previewed" not in all_types

        # Admin User Detail surfaces soul_invite_status, linked_soul_count, pending_soul_requests
        alice_det = client.get(
            f"/admin/users/{alice['id']}",
            params={"actor_user_id": admin["id"]},
            headers=admin_h,
        )
        assert alice_det.status_code == 200, alice_det.text
        assert alice_det.json()["soul_invite_status"] == "active"
        assert alice_det.json()["linked_soul_count"] == 1
        assert alice_det.json()["pending_soul_requests"] == 0

        bob_det = client.get(
            f"/admin/users/{bob['id']}",
            params={"actor_user_id": admin["id"]},
            headers=admin_h,
        )
        assert bob_det.status_code == 200, bob_det.text
        assert bob_det.json()["soul_invite_status"] == "paused"
        assert bob_det.json()["linked_soul_count"] == 1

