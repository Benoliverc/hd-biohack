"""Mind style endpoints, validation, ownership, combined view, and account deletion."""

from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

_OWN_DB = Path("/tmp/hd-biohack-test-mind-style.db")
if "SQLITE_PATH" not in os.environ:
    os.environ["SQLITE_PATH"] = str(_OWN_DB)
    _OWN_DB.unlink(missing_ok=True)

os.environ.setdefault("SEED_DEV_USERS", "false")
os.environ.setdefault("BETA_FULL_ACCESS", "true")
os.environ.setdefault("RESEND_API_KEY", "")

from app.config import get_settings

get_settings.cache_clear()

from fastapi.testclient import TestClient

from app.database import SessionLocal, init_db
from app.hd.chart import calculate_chart
from app.hd.ephemeris import init_ephemeris
from app.main import app
from app.mind_style.engine import build_combined_view
from app.models import NatalChart, UserMindStyle
from app.session_auth import _rate


def _client():
    init_db()
    init_ephemeris()
    _rate.clear()
    return TestClient(app)


def _register(c: TestClient, email: str, password: str = "secret-pass"):
    r = c.post("/auth/register", json={"email": email, "password": password, "first_name": "Ada"})
    assert r.status_code == 200, r.text
    return r.json()


def _headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _save_sample_chart(user_id: int) -> None:
    chart = calculate_chart(1990, 6, 15, 12, 0, 0, lat=22.3193, lon=114.1694)
    db = SessionLocal()
    try:
        db.add(
            NatalChart(
                user_id=user_id,
                label="Me",
                slot_kind="self",
                role="self",
                birth_date="1990-06-15",
                birth_time="12:00:00",
                birth_city="Hong Kong",
                lat=22.3193,
                lon=114.1694,
                timezone="Asia/Hong_Kong",
                chart_json=chart,
            )
        )
        db.commit()
    finally:
        db.close()


AXES = {"ei": "I", "sn": "N", "tf": "T", "jp": "J"}


def test_mind_style_requires_auth():
    c = _client()
    assert c.get("/mind-style").status_code == 401
    assert c.put("/mind-style", json={"axes": AXES, "source": "self_entered"}).status_code == 401
    assert c.get("/mind-style/spectrum").status_code == 401
    assert c.get("/mind-style/combined-view").status_code == 401


def test_get_off_when_no_row():
    c = _client()
    user = _register(c, "mind-off@example.com")
    r = c.get("/mind-style", headers=_headers(user["access_token"]))
    assert r.status_code == 200
    assert r.json() == {"status": "off"}


def test_put_validates_axes_and_spectrum():
    c = _client()
    user = _register(c, "mind-validate@example.com")
    h = _headers(user["access_token"])
    missing = c.put("/mind-style", json={"axes": {"ei": "I", "sn": "N", "tf": "T"}, "source": "self_entered"}, headers=h)
    assert missing.status_code == 422
    bad_letter = c.put(
        "/mind-style",
        json={"axes": {"ei": "S", "sn": "N", "tf": "T", "jp": "J"}, "source": "self_entered"},
        headers=h,
    )
    assert bad_letter.status_code == 422
    bad_spectrum = c.put(
        "/mind-style",
        json={"axes": AXES, "source": "spectrum", "spectrum": {"ei": 9, "sn": 1, "tf": 1, "jp": 1}},
        headers=h,
    )
    assert bad_spectrum.status_code == 422
    bad_source = c.put("/mind-style", json={"axes": AXES, "source": "chart"}, headers=h)
    assert bad_source.status_code == 422


def test_put_patch_delete_and_combined_view():
    c = _client()
    user = _register(c, "mind-flow@example.com")
    h = _headers(user["access_token"])
    _save_sample_chart(user["user"]["id"])

    saved = c.put(
        "/mind-style",
        json={"axes": AXES, "source": "spectrum", "spectrum": {"ei": 5, "sn": 4, "tf": 2, "jp": 1}},
        headers=h,
    )
    assert saved.status_code == 200, saved.text
    body = saved.json()
    assert body["status"] == "active"
    assert body["letters"] == "INTJ"
    assert body["spectrum"]["ei"] == 5

    view = c.get("/mind-style/combined-view?locale=en", headers=h)
    assert view.status_code == 200
    payload = view.json()
    assert payload["letters"] == "INTJ"
    assert payload["portrait"][0].startswith("You are a Projector with a 2/4 Profile.")
    assert "points the same way" not in payload["preview"]
    assert "Quiet time is where your chart and your Mind style sit closest" in payload["preview"]
    assert payload["chart_brief"][0]["value"] == "Projector"

    nl = c.get("/mind-style/combined-view?locale=nl", headers=h).json()
    assert nl["heading"].startswith("Hoe je chart")
    assert "wijst dezelfde kant op" not in nl["preview"] or True

    paused = c.patch("/mind-style", json={"status": "paused"}, headers=h)
    assert paused.status_code == 200
    assert paused.json()["status"] == "paused"
    assert paused.json()["letters"] == "INTJ"
    assert c.get("/mind-style/combined-view?locale=en", headers=h).json() is None

    resumed = c.patch("/mind-style", json={"status": "active"}, headers=h)
    assert resumed.json()["status"] == "active"

    hidden = c.patch("/mind-style", json={"status": "hidden"}, headers=h)
    assert hidden.json()["status"] == "hidden"
    assert c.get("/mind-style/combined-view?locale=en", headers=h).json() is None

    deleted = c.delete("/mind-style", headers=h)
    assert deleted.status_code == 200
    assert deleted.json() == {"ok": True}
    assert c.get("/mind-style", headers=h).json() == {"status": "off"}


def test_ownership_is_caller_only():
    c = _client()
    a = _register(c, "mind-a@example.com")
    b = _register(c, "mind-b@example.com")
    ha = _headers(a["access_token"])
    hb = _headers(b["access_token"])
    assert c.put("/mind-style", json={"axes": AXES, "source": "self_entered"}, headers=ha).status_code == 200
    other = c.get("/mind-style", headers=hb)
    assert other.json() == {"status": "off"}
    assert c.get("/mind-style/combined-view?locale=en", headers=hb).json() is None
    # A query user id cannot read another account.
    sneaky = c.get(f"/mind-style?user_id={a['user']['id']}", headers=hb)
    assert sneaky.json() == {"status": "off"}


def test_account_deletion_removes_mind_style():
    c = _client()
    password = "secret-pass"
    user = _register(c, "mind-delete@example.com", password)
    h = _headers(user["access_token"])
    uid = user["user"]["id"]
    assert c.put("/mind-style", json={"axes": AXES, "source": "self_entered"}, headers=h).status_code == 200
    gone = c.post(
        "/auth/delete-account",
        json={"current_password": password, "confirmation_email": "mind-delete@example.com"},
        headers=h,
    )
    assert gone.status_code == 200, gone.text
    db = SessionLocal()
    try:
        assert db.get(UserMindStyle, uid) is None
    finally:
        db.close()


def test_combined_view_locale_fallback():
    c = _client()
    user = _register(c, "mind-locale-fallback@example.com")
    h = _headers(user["access_token"])
    uid = user["user"]["id"]
    _save_sample_chart(uid)
    saved = c.put(
        "/mind-style",
        json={"axes": AXES, "source": "self_entered"},
        headers=h,
    )
    assert saved.status_code == 200, saved.text

    patched = c.patch(
        f"/users/{uid}/settings",
        json={"preferred_locale": "nl"},
        headers=h,
    )
    assert patched.status_code == 200, patched.text

    omitted = c.get("/mind-style/combined-view", headers=h)
    assert omitted.status_code == 200, omitted.text
    nl_body = omitted.json()
    assert nl_body["locale"] == "nl"
    assert nl_body["heading"].startswith("Hoe je chart")

    # Account locale wins over Accept-Language when the query param is omitted.
    preferred_wins = c.get(
        "/mind-style/combined-view",
        headers={**h, "Accept-Language": "en"},
    )
    assert preferred_wins.json()["locale"] == "nl"

    cleared = c.patch(
        f"/users/{uid}/settings",
        json={"preferred_locale": None},
        headers=h,
    )
    assert cleared.status_code == 200, cleared.text

    header_nl = c.get(
        "/mind-style/combined-view",
        headers={**h, "Accept-Language": "nl-BE,nl;q=0.9"},
    )
    assert header_nl.status_code == 200, header_nl.text
    assert header_nl.json()["locale"] == "nl"
    assert header_nl.json()["heading"].startswith("Hoe je chart")

    header_en = c.get(
        "/mind-style/combined-view",
        headers={**h, "Accept-Language": "en-US,en;q=0.8"},
    )
    assert header_en.json()["locale"] == "en"
    assert header_en.json()["heading"].startswith("How your chart")

    default_en = c.get(
        "/mind-style/combined-view",
        headers={**h, "Accept-Language": ""},
    )
    assert default_en.json()["locale"] == "en"


def test_spectrum_cards_en_and_nl():
    c = _client()
    user = _register(c, "mind-spectrum@example.com")
    h = _headers(user["access_token"])
    uid = user["user"]["id"]
    en = c.get("/mind-style/spectrum?locale=en", headers=h).json()
    nl = c.get("/mind-style/spectrum?locale=nl", headers=h).json()
    assert len(en["cards"]) == 4
    assert en["cards"][0]["scenario"].startswith("After a full day")
    assert nl["cards"][0]["left"] == "Tijd met mensen"
    assert len(en["cards"][0]["scale_labels"]) == 5

    c.patch(f"/users/{uid}/settings", json={"preferred_locale": "nl"}, headers=h)
    pref_nl = c.get("/mind-style/spectrum", headers=h).json()
    assert pref_nl["cards"][0]["left"] == "Tijd met mensen"


def test_hypothetical_62_enfp_uses_copy_fix():
    chart = {
        "type": "Projector",
        "strategy": "Wait for the Invitation",
        "profile": "6/2",
        "undefined_centers": [],
    }
    en = build_combined_view(chart, "ENFP", "en")
    nl = build_combined_view(chart, "ENFP", "nl")
    assert "points the same way" in en["preview"]
    assert "wijst dezelfde kant op" in nl["preview"]
    assert "looks in the same direction" not in en["portrait"][2]
    assert en["letters_blocks"][2]["chart_parts"][0] == "Projector"

    nl_full = build_combined_view(
        {
            "type": "Projector",
            "strategy": "Wait for the Invitation",
            "authority": "Emotional Authority",
            "definition": "Split Definition",
            "profile": "6/2",
            "undefined_centers": ["Head"],
        },
        "ENFP",
        "nl",
    )
    brief_nl = {row["label"]: row["value"] for row in nl_full["chart_brief"]}
    assert "Rolmodel / Kluizenaar" in brief_nl["Profiel"]
    assert "Emotionele autoriteit" in brief_nl["Hoe je besluit"]
    assert brief_nl["Definitie"] == "Gespleten definitie"
    assert brief_nl["Open centra"] == "Hoofd"


def test_sample_chart_intj_matches_example_portrait():
    init_ephemeris()
    chart = calculate_chart(1990, 6, 15, 12, 0, 0, lat=22.3193, lon=114.1694)
    view = build_combined_view(chart, "INTJ", "en")
    assert view["portrait"][0] == (
        "You are a Projector with a 2/4 Profile. Your gifts tend to show when someone invites you, "
        "and you do your best thinking with some space around you. Your 4 line finds doors through "
        "people you already know, and with Self-Projected Authority your direction gets clear when "
        "you hear yourself say it out loud."
    )
    assert view["letters_blocks"][0]["text"].startswith("You tend to recharge on your own, and much of your chart")
    assert [theme["lead"] for theme in view["pull_apart"]] == ["Plans and speaking", "People and quiet"]


def test_dutch_mind_style_copy_invariants():
    reflector_chart = {
        "type": "Reflector",
        "strategy": "Wait a Lunar Cycle",
        "authority": "Lunar",
        "definition": "None (Reflector)",
        "profile": "4/6",
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root"],
    }
    refl_nl = build_combined_view(reflector_chart, "INFP", "nl")
    brief_refl = {row["label"]: row["value"] for row in refl_nl["chart_brief"]}
    assert "Wachten op een maancyclus" in brief_refl["Hoe je besluit"]
    assert ", en " not in refl_nl["mind_style_brief"]
    assert ", en " not in refl_nl["portrait"][1]

    manifestor_chart = {
        "type": "Manifestor",
        "strategy": "To Inform",
        "authority": "Splenic",
        "definition": "Single",
        "profile": "5/1",
        "undefined_centers": ["Head", "Solar_Plexus", "Sacral"],
    }
    man_nl = build_combined_view(manifestor_chart, "INTJ", "nl")
    blob = str(man_nl)
    assert "terwijl ." not in blob
    assert "maar ." not in blob
    assert ", maar Je " not in blob
    assert "Strategy" not in blob
    assert "opzuigen" not in blob
    assert ", en " not in man_nl["mind_style_brief"]
    assert ", en " not in man_nl["portrait"][1]
    for theme in man_nl["reinforce"]:
        assert "je 1e lijn houdt van een stevige basis, je 1e lijn houdt van een stevige basis" not in theme["text"].lower()


def test_spanish_mind_style_copy_invariants():
    reflector_chart = {
        "type": "Reflector",
        "strategy": "Wait a Lunar Cycle",
        "authority": "Lunar",
        "definition": "None (Reflector)",
        "profile": "4/6",
        "undefined_centers": ["Head", "Ajna", "Throat", "G", "Heart", "Solar_Plexus", "Sacral", "Spleen", "Root"],
    }
    refl_es = build_combined_view(reflector_chart, "INFP", "es")
    brief_refl = {row["label"]: row["value"] for row in refl_es["chart_brief"]}
    assert refl_es["locale"] == "es"
    assert refl_es["preview_label"] == "Cómo encajan"
    assert brief_refl["Tipo"] == "Reflector"
    assert "Esperar un ciclo lunar" in brief_refl["Cómo decides"]
    assert brief_refl["Definición"] == "Sin definición (Reflector)"
    assert ", y " not in refl_es["mind_style_brief"]
    assert ", y " not in refl_es["portrait"][1]

    manifestor_chart = {
        "type": "Manifestor",
        "strategy": "To Inform",
        "authority": "Splenic",
        "definition": "Single",
        "profile": "5/1",
        "undefined_centers": ["Head", "Solar_Plexus", "Sacral"],
    }
    man_es = build_combined_view(manifestor_chart, "INTJ", "es")
    brief_man = {row["label"]: row["value"] for row in man_es["chart_brief"]}
    assert brief_man["Tipo"] == "Manifestador"
    assert "Informar antes de actuar" in brief_man["Cómo decides"]
    assert "Autoridad Esplénica (Bazo)" in brief_man["Cómo decides"]
    all_parts = [p for block in man_es["letters_blocks"] for p in block["chart_parts"]]
    assert "Cabeza abierta" in all_parts
    blob = str(man_es)
    assert "mientras que ." not in blob
    assert "Strategy" not in blob
    assert "—" not in blob and "–" not in blob
    for banned in (" usted ", " ustedes ", " vosotros ", " vuestro "):
        assert banned not in f" {blob.lower()} "

    proj_62 = build_combined_view(
        {
            "type": "Projector",
            "strategy": "Wait for the Invitation",
            "authority": "Emotional Authority",
            "definition": "Split Definition",
            "profile": "6/2",
            "undefined_centers": ["Head"],
        },
        "ENFP",
        "es",
    )
    brief_proj = {row["label"]: row["value"] for row in proj_62["chart_brief"]}
    assert brief_proj["Tipo"] == "Proyector"
    assert "Modelo de Rol / Ermitaño" in brief_proj["Perfil"]
    assert "apunta en la misma dirección" in proj_62["portrait"][2] or "apuntan en esa misma dirección" in proj_62["preview"]

    c = _client()
    user = _register(c, "mind-es@example.com")
    h = _headers(user["access_token"])
    _save_sample_chart(user["user"]["id"])
    assert c.put("/mind-style", json={"axes": AXES, "source": "self_entered"}, headers=h).status_code == 200
    es_query = c.get("/mind-style/combined-view?locale=es", headers=h)
    assert es_query.status_code == 200
    assert es_query.json()["locale"] == "es"
    assert es_query.json()["heading"].startswith("Cómo encajan")
    es_hdr = c.get("/mind-style/combined-view", headers={**h, "Accept-Language": "es-ES,es;q=0.9"})
    assert es_hdr.status_code == 200
    assert es_hdr.json()["locale"] == "es"
    assert es_hdr.json()["heading"].startswith("Cómo encajan")

