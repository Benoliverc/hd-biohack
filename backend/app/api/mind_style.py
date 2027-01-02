"""Mind style endpoints. Every route acts only on the caller's own row."""

from __future__ import annotations

from ..time_utils import format_utc_z, utcnow_naive

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..hd.chart import present_chart
from ..mind_style.engine import build_combined_view
from ..mind_style.spectrum import spectrum_payload
from ..models import NatalChart, User, UserMindStyle
from ..schemas import MindStyleDeleteOut, MindStyleStateOut
from ..session_auth import get_current_user, rate_limit

router = APIRouter()

AXIS_LETTERS = {
    "ei": {"E", "I"},
    "sn": {"S", "N"},
    "tf": {"T", "F"},
    "jp": {"J", "P"},
}
STATUSES = {"active", "paused", "hidden"}
SOURCES = {"self_entered", "spectrum"}


class AxesIn(BaseModel):
    ei: str
    sn: str
    tf: str
    jp: str


class SpectrumIn(BaseModel):
    ei: int | None = None
    sn: int | None = None
    tf: int | None = None
    jp: int | None = None


class MindStylePut(BaseModel):
    axes: AxesIn
    source: str
    spectrum: SpectrumIn | None = None


class MindStylePatch(BaseModel):
    status: str | None = None


def _locale(locale: str | None) -> str:
    low = (locale or "").lower()
    if low.startswith("nl"):
        return "nl"
    if low.startswith("es"):
        return "es"
    return "en"


def _accept_language_tag(header: str | None) -> str | None:
    if not header:
        return None
    first = header.split(",", 1)[0].split(";", 1)[0].strip()
    return first or None


def _combined_view_locale(
    locale: str | None,
    preferred_locale: str | None,
    accept_language: str | None,
) -> str:
    """Query locale, then account preferred_locale, then Accept-Language, then en."""
    if locale is not None and locale.strip():
        return _locale(locale)
    if preferred_locale and preferred_locale.strip():
        return _locale(preferred_locale)
    header_tag = _accept_language_tag(accept_language)
    if header_tag:
        return _locale(header_tag)
    return "en"


def _row_out(row: UserMindStyle | None) -> dict:
    if row is None:
        return {"status": "off"}
    status = row.status if row.letters else ("hidden" if row.status == "hidden" else "off")
    if row.status == "hidden":
        status = "hidden"
    elif row.status == "paused" and row.letters:
        status = "paused"
    elif row.letters and row.status == "active":
        status = "active"
    elif not row.letters:
        status = "hidden" if row.status == "hidden" else "off"
    return {
        "status": status,
        "letters": row.letters,
        "axes": {"ei": row.axis_ei, "sn": row.axis_sn, "tf": row.axis_tf, "jp": row.axis_jp},
        "source": row.source,
        "spectrum": {
            "ei": row.spectrum_ei,
            "sn": row.spectrum_sn,
            "tf": row.spectrum_tf,
            "jp": row.spectrum_jp,
        },
        "updated_at": format_utc_z(row.updated_at) if row.updated_at else None,
    }


def _validate_axes(axes: AxesIn) -> dict[str, str]:
    values = {"ei": axes.ei, "sn": axes.sn, "tf": axes.tf, "jp": axes.jp}
    cleaned = {}
    for axis, allowed in AXIS_LETTERS.items():
        letter = (values[axis] or "").strip().upper()
        if letter not in allowed:
            raise HTTPException(422, "Each axis needs one of its two letters.")
        cleaned[axis] = letter
    return cleaned


def _validate_spectrum(spectrum: SpectrumIn | None) -> dict[str, int | None]:
    if spectrum is None:
        return {"ei": None, "sn": None, "tf": None, "jp": None}
    out: dict[str, int | None] = {}
    for axis in AXIS_LETTERS:
        value = getattr(spectrum, axis)
        if value is None:
            out[axis] = None
            continue
        if isinstance(value, bool) or not isinstance(value, int) or value < 1 or value > 5:
            raise HTTPException(422, "Each spectrum value must be from 1 to 5.")
        out[axis] = value
    return out


def _own_chart(db: Session, user: User) -> NatalChart | None:
    return (
        db.query(NatalChart)
        .filter(NatalChart.user_id == user.id, NatalChart.slot_kind != "friend")
        .order_by(NatalChart.id.desc())
        .first()
    )


@router.get("/mind-style", response_model=MindStyleStateOut, response_model_exclude_none=True)
def get_mind_style(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = db.get(UserMindStyle, user.id)
    return _row_out(row)


@router.put("/mind-style", response_model=MindStyleStateOut, response_model_exclude_none=True)
def put_mind_style(
    body: MindStylePut,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rate_limit("mind-style-write", limit=60, window_sec=60, request=request)
    if body.source not in SOURCES:
        raise HTTPException(422, "Source must be self_entered or spectrum.")
    axes = _validate_axes(body.axes)
    spectrum = _validate_spectrum(body.spectrum)
    letters = axes["ei"] + axes["sn"] + axes["tf"] + axes["jp"]
    now = utcnow_naive()
    row = db.get(UserMindStyle, user.id)
    if row is None:
        row = UserMindStyle(user_id=user.id, created_at=now)
        db.add(row)
        row.activated_at = now
    elif row.letters != letters:
        row.letters_changed_at = now
        if row.activated_at is None:
            row.activated_at = now
    row.axis_ei = axes["ei"]
    row.axis_sn = axes["sn"]
    row.axis_tf = axes["tf"]
    row.axis_jp = axes["jp"]
    row.letters = letters
    row.source = body.source
    row.spectrum_ei = spectrum["ei"]
    row.spectrum_sn = spectrum["sn"]
    row.spectrum_tf = spectrum["tf"]
    row.spectrum_jp = spectrum["jp"]
    row.status = "active"
    row.updated_at = now
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        row = db.get(UserMindStyle, user.id)
        if row is None:
            raise
        if row.letters != letters:
            row.letters_changed_at = now
            if row.activated_at is None:
                row.activated_at = now
        row.axis_ei = axes["ei"]
        row.axis_sn = axes["sn"]
        row.axis_tf = axes["tf"]
        row.axis_jp = axes["jp"]
        row.letters = letters
        row.source = body.source
        row.spectrum_ei = spectrum["ei"]
        row.spectrum_sn = spectrum["sn"]
        row.spectrum_tf = spectrum["tf"]
        row.spectrum_jp = spectrum["jp"]
        row.status = "active"
        row.updated_at = now
        db.commit()
    db.refresh(row)
    return _row_out(row)


@router.patch("/mind-style", response_model=MindStyleStateOut, response_model_exclude_none=True)
def patch_mind_style(
    body: MindStylePatch,
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rate_limit("mind-style-write", limit=60, window_sec=60, request=request)
    if body.status is None:
        raise HTTPException(422, "Status is required.")
    if body.status not in STATUSES:
        raise HTTPException(422, "Status must be active, paused, or hidden.")
    now = utcnow_naive()
    row = db.get(UserMindStyle, user.id)
    if row is None:
        if body.status != "hidden":
            raise HTTPException(422, "Save four letters before turning Mind style on or off.")
        row = UserMindStyle(
            user_id=user.id,
            source="self_entered",
            status="hidden",
            created_at=now,
            updated_at=now,
        )
        db.add(row)
    else:
        if body.status in {"active", "paused"} and not row.letters:
            raise HTTPException(422, "Save four letters before turning Mind style on or off.")
        if body.status == "active" and row.status != "active":
            row.activated_at = now
        row.status = body.status
        row.updated_at = now
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        row = db.get(UserMindStyle, user.id)
        if row is None:
            raise
        if body.status in {"active", "paused"} and not row.letters:
            raise HTTPException(422, "Save four letters before turning Mind style on or off.")
        if body.status == "active" and row.status != "active":
            row.activated_at = now
        row.status = body.status
        row.updated_at = now
        db.commit()
    db.refresh(row)
    return _row_out(row)


@router.delete("/mind-style", response_model=MindStyleDeleteOut)
def delete_mind_style(
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    rate_limit("mind-style-write", limit=60, window_sec=60, request=request)
    row = db.get(UserMindStyle, user.id)
    if row is not None:
        db.delete(row)
        db.commit()
    return {"ok": True}


@router.get("/mind-style/spectrum")
def get_spectrum(
    request: Request,
    locale: str | None = Query(None),
    user: User = Depends(get_current_user),
):
    resolved_locale = _combined_view_locale(
        locale,
        user.preferred_locale,
        request.headers.get("accept-language"),
    )
    return spectrum_payload(resolved_locale)


@router.get("/mind-style/combined-view")
def get_combined_view(
    request: Request,
    locale: str | None = Query(None),
    chart_id: int | None = Query(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    resolved_locale = _combined_view_locale(
        locale,
        user.preferred_locale,
        request.headers.get("accept-language"),
    )
    row = db.get(UserMindStyle, user.id)
    if row is None or row.status != "active" or not row.letters:
        return None
    chart_row = None
    if chart_id is not None:
        chart_row = db.get(NatalChart, chart_id)
        if chart_row is None or chart_row.user_id != user.id or chart_row.slot_kind == "friend":
            raise HTTPException(404, "Chart not found")
    else:
        chart_row = _own_chart(db, user)
    if chart_row is None or not chart_row.chart_json:
        return None
    chart = present_chart(chart_row.chart_json)
    return build_combined_view(chart, row.letters, resolved_locale)
