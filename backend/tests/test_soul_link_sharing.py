"""Soul link sharing, privacy redaction, pending approval, and grandfathered read access."""

from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

os.environ["SEED_DEV_USERS"] = "false"
os.environ["BETA_FULL_ACCESS"] = "false"
os.environ["SQLITE_PATH"] = str(Path("/tmp/hd-biohack-test-soul-link-sharing.db"))
Path(os.environ["SQLITE_PATH"]).unlink(missing_ok=True)

from app.config import get_settings

get_settings.cache_clear()

import pytest
from fastapi.testclient import TestClient

from app.database import SessionLocal, init_db
from app.main import app
from app.models import SoulConnection, SoulInvite, UsageEvent, User


@pytest.fixture(autouse=True)
def _isolate_beta_off():
    prev = os.environ.get("BETA_FULL_ACCESS")
    os.environ["BETA_FULL_ACCESS"] = "false"
    get_settings.cache_clear()
    yield
    if prev is None:
        os.environ.pop("BETA_FULL_ACCESS", None)
    else:
        os.environ["BETA_FULL_ACCESS"] = prev
    get_settings.cache_clear()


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

BIRTH_CAROL = {
    "birth_date": "1994-03-08",
    "birth_time": "06:45",
    "birth_city": "Utrecht, Netherlands",
    "lat": 52.0907,
    "lon": 5.1214,
}


def _register(client: TestClient, email: str, password: str = "password123") -> tuple[dict[str, str], dict]:
    r = client.post("/auth/register", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    body = r.json()
    return {"Authorization": f"Bearer {body['access_token']}"}, body["user"]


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


def _save_me(client: TestClient, headers: dict[str, str], birth: dict) -> int:
    r = client.post(
        "/chart/calculate",
        json={**birth, "save": True, "label": "Me", "slot_kind": "self", "role": "self"},
        headers=headers,
    )
    assert r.status_code == 200, r.text
    return int(r.json()["natal_chart_id"])


def test_soul_link_end_to_end_privacy_roles_and_cascade():
    init_db()
    with TestClient(app) as client:
        alice_h, alice = _register(client, "alice.soul.link@example.com")
        bob_h, bob = _register(client, "bob.soul.link@example.com")
        carol_h, carol = _register(client, "carol.soul.link@example.com")
        _set_tier(alice["id"], True)
        _set_tier(bob["id"], True)
        _set_tier(carol["id"], True)

        alice_me_id = _save_me(client, alice_h, BIRTH_ALICE)
        bob_me_id = _save_me(client, bob_h, BIRTH_BOB)
        _save_me(client, carol_h, BIRTH_CAROL)

        # 1. Create reusable invite + inline name edit + pause/resume + reset
        inv = client.get("/soul/invite", headers=alice_h)
        assert inv.status_code == 200, inv.text
        inv_body = inv.json()
        code_1 = inv_body["code"]
        assert inv_body["status"] == "active"
        assert inv_body["self_chart_ready"] is True
        assert "@" not in inv_body["display_name"]
        assert inv_body["display_name"] == "Baseline member"

        patched = client.patch(
            "/soul/invite",
            json={"first_name": "Alice"},
            headers=alice_h,
        )
        assert patched.status_code == 200, patched.text
        assert patched.json()["display_name"] == "Alice"
        assert patched.json()["has_first_name"] is True
        assert patched.json()["code"] == code_1

        # Public lookup exposes zero birth fields and zero email
        pub = client.get(f"/soul/invites/{code_1}")
        assert pub.status_code == 200, pub.text
        pub_json = pub.json()
        assert pub_json["sender_name"] == "Alice"
        raw_pub = pub.text.lower()
        for forbidden in ("alice.soul.link", "1990-05-14", "09:30", "amsterdam", "52.3676"):
            assert forbidden not in raw_pub, forbidden

        # Unknown code returns 404
        assert client.get("/soul/invites/nonexistentcode99").status_code == 404

        # Self lookup flags is_self; self preview & accept return 400
        self_pub = client.get(f"/soul/invites/{code_1}", headers=alice_h)
        assert self_pub.status_code == 200
        assert self_pub.json()["is_self"] is True
        assert client.post(
            f"/soul/invites/{code_1}/preview",
            json={"use_my_chart": True},
            headers=alice_h,
        ).status_code == 400
        assert client.post(f"/soul/invites/{code_1}/accept", headers=alice_h).status_code == 400

        # Pause blocks preview & accept
        paused = client.patch("/soul/invite", json={"status": "paused"}, headers=alice_h)
        assert paused.status_code == 200 and paused.json()["status"] == "paused"
        assert client.get(f"/soul/invites/{code_1}").json()["status"] == "paused"
        assert client.post(
            f"/soul/invites/{code_1}/preview",
            json={**BIRTH_BOB, "time_unknown": False},
        ).status_code == 409
        assert client.post(f"/soul/invites/{code_1}/accept", headers=bob_h).status_code == 409

        # Resume and rotate code -> old code is immediately invalid
        rotated = client.patch(
            "/soul/invite",
            json={"status": "active", "reset": True},
            headers=alice_h,
        )
        assert rotated.status_code == 200
        code_2 = rotated.json()["code"]
        assert code_2 != code_1
        assert client.get(f"/soul/invites/{code_1}").status_code == 404

        # 2. Guest preview (known time + unknown time), zero sender birth fields
        prev_guest = client.post(
            f"/soul/invites/{code_2}/preview",
            json={**BIRTH_BOB, "time_unknown": False, "guest_name": "Guest"},
        )
        assert prev_guest.status_code == 200, prev_guest.text
        pg = prev_guest.json()
        assert pg["sender"]["label"] == "Alice"
        assert pg["time_unknown"] is False
        assert len(pg["spectrums"]) == 3
        assert pg["positive_highlight"]["kind"] in ("spark", "bedrock", "center", "signature")
        raw_pg = prev_guest.text.lower()
        for forbidden in ("alice.soul.link", "1990-05-14", "09:30", "amsterdam"):
            assert forbidden not in raw_pg, forbidden

        prev_unknown = client.post(
            f"/soul/invites/{code_2}/preview",
            json={
                "birth_date": "1988-11-22",
                "birth_city": "Rotterdam, Netherlands",
                "lat": 51.9244,
                "lon": 4.4777,
                "time_unknown": True,
            },
        )
        assert prev_unknown.status_code == 200, prev_unknown.text
        assert prev_unknown.json()["time_unknown"] is True

        # 3. Signed-in fast preview + accept creates pending row with role='person' on both sides
        fast = client.post(
            f"/soul/invites/{code_2}/preview",
            json={"use_my_chart": True},
            headers=bob_h,
        )
        assert fast.status_code == 200, fast.text
        assert fast.json()["already_connected"] is False

        acc = client.post(f"/soul/invites/{code_2}/accept", headers=bob_h)
        assert acc.status_code == 200, acc.text
        acc_body = acc.json()
        conn_id = acc_body["connection_id"]
        virtual_id = acc_body["virtual_chart_id"]
        assert virtual_id == -conn_id
        assert acc_body["status"] == "pending"
        assert acc_body["already_connected"] is False

        # Duplicate accept is idempotent
        dup = client.post(f"/soul/invites/{code_2}/accept", headers=bob_h)
        assert dup.status_code == 200
        assert dup.json()["already_connected"] is True
        assert dup.json()["connection_id"] == conn_id

        # Bob immediately sees Alice in connected (with zero raw birth fields); Alice sees Bob in pending only
        bob_list = client.get("/soul/connections", headers=bob_h).json()
        assert len(bob_list["connected"]) == 1
        assert bob_list["connected"][0]["id"] == virtual_id
        assert bob_list["connected"][0]["source"] == "linked"
        assert bob_list["connected"][0]["role"] == "person"
        assert bob_list["connected"][0]["birth_date"] is None
        assert bob_list["connected"][0]["birth_time"] is None
        assert bob_list["connected"][0]["birth_city"] is None
        for forbidden in (
            "1990-05-14",
            "09:30",
            "amsterdam",
            "52.3676",
            "alice.soul.link",
            "birth_utc",
            "design_utc",
            "personality_jd",
            "design_jd",
            "europe/amsterdam",
        ):
            assert forbidden not in str(bob_list["connected"][0]).lower(), forbidden

        alice_list = client.get("/soul/connections", headers=alice_h).json()
        assert len(alice_list["connected"]) == 0
        assert len(alice_list["pending"]) == 1
        assert alice_list["pending"][0]["connection_id"] == conn_id

        # Alice cannot sync pending connection before approving
        assert client.post(
            "/soul/sync",
            json={"user_id": alice["id"], "self_chart_id": alice_me_id, "friend_chart_id": virtual_id, "context": "life"},
            headers=alice_h,
        ).status_code == 404

        # Bob CAN sync Alice immediately
        bob_sync = client.post(
            "/soul/sync",
            json={"user_id": bob["id"], "self_chart_id": bob_me_id, "friend_chart_id": virtual_id, "context": "life"},
            headers=bob_h,
        )
        assert bob_sync.status_code == 200, bob_sync.text
        assert bob_sync.json()["friend"]["id"] == virtual_id
        assert bob_sync.json()["friend"]["role"] == "person"

        # 4. Alice approves Bob -> both see connected, event recorded
        approve = client.post(
            f"/soul/connections/{conn_id}/respond",
            json={"action": "approve"},
            headers=alice_h,
        )
        assert approve.status_code == 200, approve.text
        assert approve.json()["status"] == "accepted"
        assert approve.json()["virtual_chart_id"] == virtual_id

        # Independent partner toggle on Alice's side does not change Bob's side
        role_a = client.patch(
            f"/soul/connections/{conn_id}/role",
            json={"role": "partner"},
            headers=alice_h,
        )
        assert role_a.status_code == 200 and role_a.json()["role"] == "partner"
        alice_sync = client.post(
            "/soul/sync",
            json={"user_id": alice["id"], "self_chart_id": alice_me_id, "friend_chart_id": virtual_id, "context": "life"},
            headers=alice_h,
        )
        assert alice_sync.status_code == 200
        assert alice_sync.json()["friend"]["role"] == "partner"
        bob_sync_after = client.post(
            "/soul/sync",
            json={"user_id": bob["id"], "self_chart_id": bob_me_id, "friend_chart_id": virtual_id, "context": "life"},
            headers=bob_h,
        )
        assert bob_sync_after.status_code == 200
        assert bob_sync_after.json()["friend"]["role"] == "person"

        # Carol (unrelated third party) cannot read, role-patch, or delete Alice-Bob connection
        assert client.post(
            "/soul/sync",
            json={"user_id": carol["id"], "self_chart_id": alice_me_id, "friend_chart_id": virtual_id, "context": "life"},
            headers=carol_h,
        ).status_code == 404
        assert client.patch(
            f"/soul/connections/{conn_id}/role",
            json={"role": "partner"},
            headers=carol_h,
        ).status_code == 404
        assert client.delete(f"/soul/connections/{conn_id}", headers=carol_h).status_code == 404

        # Carol accepts and Alice ignores
        c_acc = client.post(f"/soul/invites/{code_2}/accept", headers=carol_h)
        assert c_acc.status_code == 200
        c_conn_id = c_acc.json()["connection_id"]
        ign = client.post(
            f"/soul/connections/{c_conn_id}/respond",
            json={"action": "ignore"},
            headers=alice_h,
        )
        assert ign.status_code == 200 and ign.json()["status"] == "ignored"
        assert client.get("/soul/connections", headers=alice_h).json()["pending"] == []

        # Live chart updates reflect automatically on next sync
        old_type = bob_sync_after.json()["self"]["type"]
        _ = old_type  # smoke
        upd_bob = client.post(
            "/chart/calculate",
            json={
                "birth_date": "1985-01-12",
                "birth_time": "04:05",
                "birth_city": "Rotterdam, Netherlands",
                "lat": 51.9244,
                "lon": 4.4777,
                "natal_chart_id": bob_me_id,
                "save": True,
                "label": "Me",
                "slot_kind": "self",
                "role": "self",
            },
            headers=bob_h,
        )
        assert upd_bob.status_code == 200
        alice_list_live = client.get("/soul/connections", headers=alice_h).json()
        assert alice_list_live["connected"][0]["profile"] == upd_bob.json()["chart"]["profile"]

        # Funnel usage events recorded
        db = SessionLocal()
        try:
            ev_types = {
                row.event_type
                for row in db.query(UsageEvent)
                .filter(
                    UsageEvent.event_type.in_(
                        (
                            "soul_invite_created",
                            "soul_invite_previewed",
                            "soul_invite_accepted",
                            "soul_connection_approved",
                        )
                    )
                )
                .all()
            }
            assert ev_types == {
                "soul_invite_created",
                "soul_invite_previewed",
                "soul_invite_accepted",
                "soul_connection_approved",
            }
        finally:
            db.close()

        # Disconnect removes connection from both sides
        d = client.delete(f"/soul/connections/{conn_id}", headers=bob_h)
        assert d.status_code == 200
        assert client.get("/soul/connections", headers=alice_h).json()["connected"] == []
        assert client.get("/soul/connections", headers=bob_h).json()["connected"] == []

        # Reconnect and verify hard delete-account cascades SoulInvite + SoulConnection
        acc_again = client.post(f"/soul/invites/{code_2}/accept", headers=bob_h)
        assert acc_again.status_code == 200
        del_r = client.post(
            "/auth/delete-account",
            json={"current_password": "password123", "confirmation_email": "alice.soul.link@example.com"},
            headers=alice_h,
        )
        assert del_r.status_code == 200, del_r.text
        db = SessionLocal()
        try:
            assert db.query(SoulInvite).filter(SoulInvite.user_id == alice["id"]).count() == 0
            assert (
                db.query(SoulConnection)
                .filter(
                    (SoulConnection.requester_user_id == alice["id"])
                    | (SoulConnection.recipient_user_id == alice["id"])
                )
                .count()
                == 0
            )
        finally:
            db.close()


def test_decision_3_grandfathered_forever_when_beta_off():
    init_db()
    with TestClient(app) as client:
        assert get_settings().beta_full_access is False
        host_h, host = _register(client, "host.gf@example.com")
        other_h, other = _register(client, "other.gf@example.com")
        guest_h, guest = _register(client, "guest.gf@example.com")

        _set_tier(host["id"], True)
        _set_tier(other["id"], True)
        host_me = _save_me(client, host_h, BIRTH_ALICE)
        _save_me(client, other_h, BIRTH_BOB)
        guest_me = _save_me(client, guest_h, BIRTH_CAROL)

        host_code = client.get("/soul/invite", headers=host_h).json()["code"]
        other_code = client.get("/soul/invite", headers=other_h).json()["code"]

        # 0-person Free guest can accept their FIRST invite link cleanly
        assert guest["subscription_tier"] == "free"
        first = client.post(f"/soul/invites/{host_code}/accept", headers=guest_h)
        assert first.status_code == 200, first.text
        first_vid = first.json()["virtual_chart_id"]

        # Guest keeps 100% full /soul/sync read access forever even while Free
        sync_ok = client.post(
            "/soul/sync",
            json={"user_id": guest["id"], "self_chart_id": guest_me, "friend_chart_id": first_vid, "context": "life"},
            headers=guest_h,
        )
        assert sync_ok.status_code == 200, sync_ok.text

        # Guest CANNOT add a second Soul connection while Free
        second = client.post(f"/soul/invites/{other_code}/accept", headers=guest_h)
        assert second.status_code == 403, second.text

        # Existing manual friend added while Pro stays readable forever after downgrade to Free
        manual_friend = client.post(
            "/chart/calculate",
            json={**BIRTH_CAROL, "save": True, "label": "ManualFriend", "slot_kind": "friend", "role": "person"},
            headers=host_h,
        )
        assert manual_friend.status_code == 200, manual_friend.text
        manual_id = manual_friend.json()["natal_chart_id"]
        _set_tier(host["id"], False)

        manual_sync = client.post(
            "/soul/sync",
            json={"user_id": host["id"], "self_chart_id": host_me, "friend_chart_id": manual_id, "context": "life"},
            headers=host_h,
        )
        assert manual_sync.status_code == 200, manual_sync.text

        # Host (now Free with 1 existing manual friend) cannot add another manual friend
        blocked_manual = client.post(
            "/chart/calculate",
            json={**BIRTH_BOB, "save": True, "label": "Extra", "slot_kind": "friend", "role": "person"},
            headers=host_h,
        )
        assert blocked_manual.status_code == 403, blocked_manual.text
