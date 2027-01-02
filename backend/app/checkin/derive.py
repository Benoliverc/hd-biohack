"""Derive Today energy + preferred space from natal × transit overlay (no self-ask)."""

from __future__ import annotations

from datetime import date
from typing import Any, Callable


from ..hd.channels import MOTORS, active_channels, defined_centers
from ..hd.chart import FAST_TRANSIT_PLANETS, daily_overlay_weather
from .novelty import (
    CONDITIONING_CAPTION,
    compute_daily_signal,
    compute_sky_story,
    compute_vs_yesterday,
    hkt_today,
)
from .rules import PreferredSpace, compute_main_action
from .prescription import attach_prescription

ENERGY_LABELS = {
    1: "Drained",
    2: "Low",
    3: "Steady",
    4: "Charged",
    5: "Hyper",
}

SPACE_LABELS = {
    "people": "People",
    "alone": "Alone",
    "nature": "Nature",
    "focus": "Focus corner",
    "out": "Out & about",
}


def _drv(key: str, text: str, **params: Any) -> dict[str, Any]:
    part: dict[str, Any] = {"key": key, "text": text}
    clean = {k: v for k, v in params.items() if v is not None and v != ""}
    if clean:
        part["params"] = clean
    return part


def _as_set(values: Any) -> set[str]:
    if not values:
        return set()
    return {str(v) for v in values}


def _bridges(overlay: dict[str, Any] | None) -> list[dict[str, Any]]:
    raw = (overlay or {}).get("bridged_channels") or []
    out: list[dict[str, Any]] = []
    for b in raw:
        if isinstance(b, dict):
            out.append(b)
    return out


def _bridge_centers(bridges: list[dict[str, Any]]) -> set[str]:
    centers: set[str] = set()
    for b in bridges:
        centers |= _as_set(b.get("centers"))
    return centers


def _motor_bridges(bridges: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [b for b in bridges if _as_set(b.get("centers")) & MOTORS]


def _quiet_sky(newly: set[str], bridges: list[dict[str, Any]]) -> bool:
    return not newly and not bridges


def _energy_band(
    *,
    hd_type: str,
    natal_defined: set[str],
    newly: set[str],
    bridges: list[dict[str, Any]],
    has_seasonal: bool = False,
) -> tuple[int, list[dict[str, Any]]]:
    """First-match energy banding. Returns (level 1–5, driver parts)."""
    drivers: list[dict[str, Any]] = []
    motor_new = newly & MOTORS
    sacral_borrowed = "Sacral" in newly
    root_borrowed = "Root" in newly
    sp_borrowed = "Solar_Plexus" in newly
    heart_borrowed = "Heart" in newly
    sacral_natal = "Sacral" in natal_defined
    projector_like = hd_type in ("Projector", "Reflector")

    # Hyper (5)
    motor_bridge_list = _motor_bridges(bridges)
    if len(motor_new) >= 2 and "Root" in motor_new:
        drivers.append(_drv("today.driver.multipleMotorsRoot", "multiple motors newly defined including Root"))
        return 5, drivers
    if sacral_borrowed and root_borrowed:
        drivers.append(_drv("today.driver.tempSacralRoot", "temporary Sacral + Root via overlay"))
        return 5, drivers
    if sp_borrowed and root_borrowed:
        drivers.append(_drv("today.driver.tempSpRoot", "temporary Solar Plexus + Root via overlay"))
        return 5, drivers
    if sacral_borrowed and heart_borrowed:
        drivers.append(_drv("today.driver.tempSacralHeart", "temporary Sacral + Heart via fast overlay"))
        return 5, drivers
    if len(motor_bridge_list) >= 3:
        drivers.append(_drv("today.driver.threeMotorBridges", f"{len(motor_bridge_list)} fast personal motor bridges active", n=len(motor_bridge_list)))
        return 5, drivers

    # Charged (4) — after Hyper pairs ruled out
    if sacral_borrowed:
        drivers.append(_drv("today.driver.tempSacralBorrowed", "temporary Sacral via bridge: borrowed energy, not a Type change"))
        return 4, drivers
    if heart_borrowed:
        drivers.append(_drv("today.driver.tempHeartBorrowed", "temporary Heart (Ego) via overlay: borrowed willpower"))
        return 4, drivers

    if len(motor_bridge_list) >= 2:
        drivers.append(_drv("today.driver.motorBridges", f"{len(motor_bridge_list)} personal motor bridges active", n=len(motor_bridge_list)))
        return 4, drivers

    # Drained (1)
    if root_borrowed and not sacral_borrowed and (not sacral_natal or projector_like):
        drivers.append(_drv("today.driver.rootWithoutSacral", "Root pressure without Sacral fuel"))
        return 1, drivers

    # Low (2)
    if newly and newly <= {"Head", "Ajna"}:
        drivers.append(_drv("today.driver.mindOnlyNewly", "mind-only newly defined (Head/Ajna)"))
        return 2, drivers
    if projector_like and _quiet_sky(newly, bridges):
        if has_seasonal:
            drivers.append(_drv("today.driver.seasonalBackdropOnly", "quiet daily weather; seasonal bridges in background"))
        else:
            drivers.append(_drv("today.driver.typeQuietSky", f"{hd_type} with quiet personal sky", type=hd_type))
        return 2, drivers

    # Steady (3)
    if has_seasonal and not newly and not bridges:
        drivers.append(_drv("today.driver.seasonalBackdropOnly", "quiet daily weather; seasonal bridges in background"))
    elif newly:
        drivers.append(_drv("today.driver.mildOverlay", "mild overlay, no extreme motor pattern"))
    else:
        drivers.append(_drv("today.driver.noSpike", "no strong personal conditioning spike"))
    return 3, drivers


def _preferred_space(
    *,
    hd_type: str,
    natal_defined: set[str],
    newly: set[str],
    bridges: list[dict[str, Any]],
) -> tuple[PreferredSpace, list[dict[str, Any]]]:
    """First-match preferred space. Returns (space, driver parts)."""
    drivers: list[dict[str, Any]] = []
    bridge_centers = _bridge_centers(bridges)
    sp_open = "Solar_Plexus" not in natal_defined

    if "G" in newly:
        drivers.append(_drv("today.driver.gCenterNature", "G center conditioning → nature / direction reset"))
        return "nature", drivers

    if newly & {"Head", "Ajna"}:
        drivers.append(_drv("today.driver.headAjnaFocus", "Head/Ajna newly defined → focus corner"))
        return "focus", drivers

    if "Solar_Plexus" in newly and sp_open:
        drivers.append(_drv("today.driver.spBorrowedAlone", "Solar Plexus borrowed (natal open) → alone"))
        return "alone", drivers

    if "Solar_Plexus" in natal_defined and "Solar_Plexus" in bridge_centers:
        drivers.append(_drv("today.driver.spDefinedPeople", "defined Solar Plexus + bridge → people"))
        return "people", drivers

    if "Root" in newly and "Sacral" not in newly:
        drivers.append(_drv("today.driver.rootNoSacralNature", "Root newly without Sacral → nature"))
        return "nature", drivers

    if "Sacral" in newly or "Sacral" in bridge_centers:
        drivers.append(_drv("today.driver.sacralOut", "Sacral borrow/bridge → out & about"))
        return "out", drivers

    if "Throat" in bridge_centers:
        drivers.append(_drv("today.driver.throatPeople", "Throat personal bridge → people"))
        return "people", drivers

    if hd_type == "Projector" and _quiet_sky(newly, bridges):
        drivers.append(_drv("today.driver.projectorAlone", "Projector quiet sky → alone"))
        return "alone", drivers

    if hd_type == "Manifestor":
        drivers.append(_drv("today.driver.manifestorAlone", "Manifestor → alone / protected window"))
        return "alone", drivers

    if hd_type in ("Generator", "Manifesting Generator"):
        drivers.append(_drv("today.driver.typeDefaultFocus", f"{hd_type} default → focus corner", type=hd_type))
        return "focus", drivers

    if hd_type == "Reflector":
        drivers.append(_drv("today.driver.reflectorOut", "Reflector → sample the wider field"))
        return "out", drivers

    drivers.append(_drv("today.driver.defaultFocus", "default focus corner"))
    return "focus", drivers


def _energy_space_slot(
    *,
    energy_today: int | None,
    space_today: str | None,
    prev_indication: dict[str, Any] | None,
) -> str:
    """Highlight vs quiet from today's energy/space vs yesterday's, not vs_yesterday pills."""
    prev = prev_indication or {}
    energy_yest = prev.get("energy_level")
    space_yest = prev.get("preferred_space")
    if energy_yest is None or space_yest is None or energy_today is None or space_today is None:
        return "highlight"
    if energy_today != energy_yest or space_today != space_yest:
        return "highlight"
    if energy_today in (1, 2, 5):
        return "highlight"
    return "quiet"


def _attach_novelty(
    payload: dict[str, Any],
    *,
    natal: dict[str, Any] | None,
    transit: dict[str, Any] | None,
    overlay: dict[str, Any] | None,
    prev_transit: dict[str, Any] | None,
    prev_overlay: dict[str, Any] | None,
    prev_indication: dict[str, Any] | None,
    day: date | None,
    calc_transit: Callable[..., dict[str, Any]] | None = None,
    calc_overlay: Callable[..., dict[str, Any] | None] | None = None,
    tz_name: str | None = None,
) -> dict[str, Any]:
    bucket_day = day or hkt_today(tz_name)
    daily = compute_daily_signal(
        natal=natal,
        transit=transit,
        overlay=overlay,
        prev_transit=prev_transit,
        prev_overlay=prev_overlay,
        day=bucket_day,
        calc_transit=calc_transit,
        calc_overlay=calc_overlay,
        tz_name=tz_name,
    )
    vs = compute_vs_yesterday(
        natal=natal,
        transit=transit,
        overlay=overlay,
        prev_transit=prev_transit,
        prev_overlay=prev_overlay,
        energy_today=payload.get("energy_level"),
        energy_yest=(prev_indication or {}).get("energy_level"),
        space_today=payload.get("preferred_space"),
        space_yest=(prev_indication or {}).get("preferred_space"),
        daily_source=daily.get("source"),
        continuity_headline=daily.get("headline") if daily.get("source") == "continuity" else None,
    )
    payload["daily_signal"] = daily
    payload["vs_yesterday"] = vs
    payload["energy_space_slot"] = _energy_space_slot(
        energy_today=payload.get("energy_level"),
        space_today=payload.get("preferred_space"),
        prev_indication=prev_indication,
    )
    payload["has_previous_indication"] = prev_indication is not None
    payload["conditioning_caption"] = CONDITIONING_CAPTION
    payload["sky_story"] = compute_sky_story(
        natal=natal,
        transit=transit,
        overlay=overlay,
        prev_transit=prev_transit,
        prev_overlay=prev_overlay,
        day=bucket_day,
        daily_signal=daily,
        calc_transit=calc_transit,
        calc_overlay=calc_overlay,
        tz_name=tz_name,
    )
    return payload



def _with_prescription(
    payload: dict[str, Any],
    *,
    natal: dict[str, Any] | None,
    transit: dict[str, Any] | None,
    overlay: dict[str, Any] | None,
    day: date | None,
    owned_names: list[str] | None = None,
    inventory_notes: dict[str, str] | None = None,
    biohacking_unlocked: bool = False,
    history: list[dict[str, Any]] | None = None,
    avoid_supplement_ids: set[str] | None = None,
    usual_names: list[str] | None = None,
    usual_when_by_name: dict[str, str] | None = None,
    tz_name: str | None = None,
    user_key: str | None = None,
    chart_key: str | None = None,
    avoid_move_texts: list[str] | None = None,
    avoid_move_texts_today: list[str] | None = None,
    pinned_kit_item_ids: set[str] | None = None,
    fact_history: list[dict[str, Any]] | None = None,
    login_count: int | None = None,
) -> dict[str, Any]:
    """Attach Move/kit/When. Free path always shows kit placeholder."""
    from .novelty import hkt_today

    day_key = (day or hkt_today(tz_name)).isoformat()
    return attach_prescription(
        payload,
        natal=natal,
        transit=transit,
        overlay=overlay,
        day_key=day_key,
        owned_names=owned_names,
        inventory_notes=inventory_notes,
        biohacking_unlocked=biohacking_unlocked,
        history=history,
        avoid_supplement_ids=avoid_supplement_ids,
        usual_names=usual_names,
        usual_when_by_name=usual_when_by_name,
        replace_main_action=True,
        user_key=user_key,
        chart_key=chart_key,
        avoid_move_texts=avoid_move_texts,
        avoid_move_texts_today=avoid_move_texts_today,
        pinned_kit_item_ids=pinned_kit_item_ids,
        fact_history=fact_history,
        login_count=login_count,
    )


def _no_natal_indication(
    transit: dict[str, Any] | None,
    *,
    prev_transit: dict[str, Any] | None = None,
    day: date | None = None,
    calc_transit: Callable[..., dict[str, Any]] | None = None,
    tz_name: str | None = None,
    chart_key: str | None = None,
) -> dict[str, Any]:
    """Transit-safe Steady/Charged only — never claim personal bridges."""
    transit = transit or {}
    activations = transit.get("activations")
    if isinstance(activations, list) and activations:
        gates = {
            int(a["gate"])
            for a in activations
            if isinstance(a, dict)
            and a.get("gate") is not None
            and str(a.get("planet") or "") in FAST_TRANSIT_PLANETS
        }
    else:
        gates = set(transit.get("activated_gates") or [])
    transit_defined = defined_centers(active_channels(gates)) if gates else set()
    motor_hit = transit_defined & {"Sacral", "Heart"}
    if motor_hit:
        energy = 4
        centers = ", ".join(sorted(motor_hit))
        driver_parts = [
            _drv(
                "today.driver.skyMotorsNoNatal",
                f"sky motors active ({centers}): personal overlay needs a natal chart",
                centers=centers,
            )
        ]
    else:
        energy = 3
        driver_parts = [
            _drv(
                "today.driver.skyOnlyNoNatal",
                "sky-only reading: personal Energy + Space needs a natal chart",
            )
        ]
    drivers = [d["text"] for d in driver_parts]

    space: PreferredSpace = "focus"
    action = compute_main_action(
        energy,
        space,
        natal=None,
        transit=transit,
        overlay=None,
    )
    text, why, micro = action.text, action.why, action.micro
    why = (
        f"{why.rstrip('.')} · Chart weather only (no natal), "
        "not biometric or medical; personal bridges need a saved chart."
    )
    why_parts = list(action.why_parts) + [
        {"key": "today.why.chartWeatherOnly", "params": {}}
    ]
    payload = {
        "energy_level": energy,
        "energy_label": ENERGY_LABELS[energy],
        "preferred_space": space,
        "preferred_space_label": SPACE_LABELS[space],
        "main_action_text": text,
        "main_action_why": why,
        "main_action_micro": micro,
        "main_action_key": action.action_key,
        "main_action_params": action.action_params,
        "main_action_why_parts": why_parts,
        "main_action_micro_key": action.micro_key,
        "drivers": drivers,
        "driver_parts": driver_parts,
        "has_natal": False,
        "save_chart_cta": True,
        "disclaimer": "Chart weather from today's sky, not how you feel, not medical advice.",
    }
    payload = _attach_novelty(
        payload,
        natal=None,
        transit=transit,
        overlay=None,
        prev_transit=prev_transit,
        prev_overlay=None,
        prev_indication=None,
        day=day,
        calc_transit=calc_transit,
        calc_overlay=None,
        tz_name=tz_name,
    )
    return _with_prescription(
        payload,
        natal=None,
        transit=transit,
        overlay=None,
        day=day,
        tz_name=tz_name,
        chart_key=chart_key,
    )


def derive_today_indication(
    natal: dict[str, Any] | None,
    transit: dict[str, Any] | None,
    overlay: dict[str, Any] | None,
    *,
    prev_transit: dict[str, Any] | None = None,
    prev_overlay: dict[str, Any] | None = None,
    prev_indication: dict[str, Any] | None = None,
    day: date | None = None,
    tz_name: str | None = None,
    calc_transit: Callable[..., dict[str, Any]] | None = None,
    calc_overlay: Callable[..., dict[str, Any] | None] | None = None,
    owned_names: list[str] | None = None,
    inventory_notes: dict[str, str] | None = None,
    biohacking_unlocked: bool = False,
    history: list[dict[str, Any]] | None = None,
    avoid_supplement_ids: set[str] | None = None,
    usual_names: list[str] | None = None,
    usual_when_by_name: dict[str, str] | None = None,
    user_key: str | None = None,
    chart_key: str | None = None,
    avoid_move_texts: list[str] | None = None,
    avoid_move_texts_today: list[str] | None = None,
    pinned_kit_item_ids: set[str] | None = None,
    fact_history: list[dict[str, Any]] | None = None,
    login_count: int | None = None,
) -> dict[str, Any]:
    """
    Pure function: natal × today transit overlay → energy, space, main action,
    plus Daily Novelty Contract fields (daily_signal, vs_yesterday).

    No LLM, no Protocol generate, no Type/Authority mutation claims.
    """
    if not natal:
        return _no_natal_indication(
            transit,
            prev_transit=prev_transit,
            day=day,
            calc_transit=calc_transit,
            tz_name=tz_name,
            chart_key=chart_key,
        )

    natal_defined = _as_set(natal.get("defined_centers"))
    daily_newly, daily_bridges, has_seasonal = daily_overlay_weather(overlay)
    hd_type = str(natal.get("type") or "")

    energy, energy_driver_parts = _energy_band(
        hd_type=hd_type,
        natal_defined=natal_defined,
        newly=daily_newly,
        bridges=daily_bridges,
        has_seasonal=has_seasonal,
    )
    space, space_driver_parts = _preferred_space(
        hd_type=hd_type,
        natal_defined=natal_defined,
        newly=daily_newly,
        bridges=daily_bridges,
    )

    action = compute_main_action(
        energy,
        space,
        natal=natal,
        transit=transit,
        overlay=overlay,
    )
    text, why, micro = action.text, action.why, action.micro
    why_parts = list(action.why_parts)

    # Reinforce temporary/borrowed language when Sacral is newly defined by daily weather
    if "Sacral" in daily_newly:
        if "Generator today" in why or "you are a Generator" in why.lower():
            why = why.replace("you are a Generator today", "temporary Sacral energy")
        if "borrowed" not in why.lower() and "temporary" not in why.lower():
            why = f"{why.rstrip('.')} · Temporary/borrowed Sacral, not a Type change."
            why_parts.append({"key": "today.why.borrowedSacral", "params": {}})

    seen_drv = {d["key"] for d in energy_driver_parts}
    driver_parts = energy_driver_parts + [d for d in space_driver_parts if d["key"] not in seen_drv]
    drivers = [d["text"] for d in driver_parts]
    payload = {
        "energy_level": energy,
        "energy_label": ENERGY_LABELS[energy],
        "preferred_space": space,
        "preferred_space_label": SPACE_LABELS[space],
        "main_action_text": text,
        "main_action_why": why,
        "main_action_micro": micro,
        "main_action_key": action.action_key,
        "main_action_params": action.action_params,
        "main_action_why_parts": why_parts,
        "main_action_micro_key": action.micro_key,
        "drivers": drivers,
        "driver_parts": driver_parts,
        "has_natal": True,
        "save_chart_cta": False,
        "disclaimer": "Chart weather from your design × today's sky, not biometric or medical advice.",
    }
    payload = _attach_novelty(
        payload,
        natal=natal,
        transit=transit,
        overlay=overlay,
        prev_transit=prev_transit,
        prev_overlay=prev_overlay,
        prev_indication=prev_indication,
        day=day,
        calc_transit=calc_transit,
        calc_overlay=calc_overlay,
        tz_name=tz_name,
    )
    return _with_prescription(
        payload,
        natal=natal,
        transit=transit,
        overlay=overlay,
        day=day,
        owned_names=owned_names,
        inventory_notes=inventory_notes,
        biohacking_unlocked=biohacking_unlocked,
        history=history,
        avoid_supplement_ids=avoid_supplement_ids,
        usual_names=usual_names,
        usual_when_by_name=usual_when_by_name,
        tz_name=tz_name,
        user_key=user_key,
        chart_key=chart_key,
        avoid_move_texts=avoid_move_texts,
        avoid_move_texts_today=avoid_move_texts_today,
        pinned_kit_item_ids=pinned_kit_item_ids,
        fact_history=fact_history,
        login_count=login_count,
    )
